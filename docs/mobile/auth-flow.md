# Auth flow and Turnstile on mobile

Status: frozen in M0 (2026-12-06). Lane L4 builds sign-in and the server
changes. Lane L3 consumes the session and the Turnstile token. A change after
the freeze is a contract-change commit that the integrator approves, and every
lane rebases onto it.

Contract changes: 2026-12-08, the iOS Apple token grant (§2.2) and Apple
token retention for revocation (§2.3), approved by the integrator.

## 1. Flow

```txt
native Google / Apple sheet
  └─ ID token ──► POST /api/auth/sign-in/social      (web Worker, Better Auth)
                    └─ session token (set-auth-token header)
                         └─ SecureStore
  Authorization: Bearer <session token>
       ├─► GET  /api/auth/get-session, /api/v1/**     (web Worker)
       └─► POST /api/online/identity                  (web Worker)
                └─ 90-second HMAC ticket
                     └─► first join/create/reconnect frame (game Worker)
```

Apple on Android has no native sheet and reaches the same session token
through the browser (§2.1). The game Worker is unchanged. It still only
verifies the HMAC ticket and never sees the session token.

## 2. Endpoints

| Step                   | Request                                                                                                                        | Response                                                                      |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| Google sign-in         | `POST /api/auth/sign-in/social` `{ "provider": "google", "idToken": { "token": "<id token>" } }`                               | Session JSON. The `set-auth-token` response header carries the session token. |
| Apple sign-in, iOS     | `POST /api/auth/sign-in/social` `{ "provider": "apple", "idToken": { "token": "<identity token>", "nonce": "<raw nonce>" } }`  | Same as Google.                                                               |
| Apple sign-in, Android | Better Auth's redirect flow in the system browser, bound to the app by a one-time code. See §2.1.                              | The session token from `POST /auth/native/exchange`. It is never in a link.   |
| Apple token grant, iOS | `POST /auth/native/apple/grant` `{ "authorizationCode": "<code>" }` with the bearer header, right after an Apple sign-in. §2.2 | `204`, or an error the app ignores.                                           |
| Read the session       | `GET /api/auth/get-session` with the bearer header                                                                             | Session or `null`.                                                            |
| Sign out               | `POST /api/auth/sign-out` with the bearer header                                                                               | The app deletes the token from SecureStore whatever the response.             |
| Account state          | `GET /api/v1/me`                                                                                                               | `meSchema` (incomplete, complete, or pending).                                |
| Online ticket          | `POST /api/online/identity` with the bearer header and the existing request body                                               | The existing ticket response.                                                 |

Reauthentication for A3 deletion reuses the same sign-in call. The server
binds the returning session to the same account, as `api-v1.md` says.

### 2.1 Apple on Android

Android has no native Apple sheet, so sign-in runs in the system browser
(`expo-web-browser` auth session). Better Auth checks its OAuth state cookie
in the browser that receives Apple's callback, so the flow must start in that
browser, not with a `fetch` from the app. The app link carries only a
one-time code. The code is worthless without the verifier that never leaves
the app.

```txt
app: verifier = 32 random bytes (base64url); challenge = base64url(SHA-256(verifier))
1. browser ► GET /auth/native/apple?challenge=<challenge>
             starts Better Auth's Apple sign-in in this browser
2. Apple ──► /api/auth/callback/apple   (Better Auth; session cookie set in the browser)
             └─ redirect to /auth/native/return
3. browser ► GET /auth/native/return
             stores { session token, challenge } under a one-time code
             clears the browser's session cookie (the session stays valid)
             └─ 302 shaxda://auth?code=<code>
4. app ────► POST /auth/native/exchange { "code": "...", "verifier": "..." }
             └─ 200 { "token": "<session token>" }   Cache-Control: no-store
```

- **Routes.** L4 owns `web/src/routes/auth/native/**`. These paths sit
  outside Better Auth's `/api/auth/*` handler and outside L5's `/api/v1/**`.
  The Services ID return URL stays `https://shaxda.app/api/auth/callback/apple`
  ([`sign-in-setup.md`](sign-in-setup.md)).
- **Challenge.** Exactly 43 base64url characters. The start route refuses
  anything else with 400 and carries the challenge through Better Auth's
  `callbackURL` to the return route.
- **Code.** At least 128 random bits, valid for 60 seconds, single use. It
  lives in Better Auth's existing `verification` table under the identifier
  prefix `native-auth:`, so no migration is needed. An unknown, expired or
  reused code, or a wrong verifier, gets the same
  `400 { "error": "invalid_code" }`. Every exchange attempt deletes the code.
- **Token.** The exchange returns the same session token that the
  `set-auth-token` header carries for the other sign-ins. The app stores it
  in SecureStore and reads the session with `GET /api/auth/get-session`. The
  token never appears in a URL, a link, a page or a log.
- **Errors.** A failed or refused Apple sign-in returns
  `shaxda://auth?error=failed`, and the app shows the Somali sign-in error. A
  cancelled browser session returns nothing, and the app stays signed out.
- **Accounts.** New accounts take the same pending-name path as every other
  sign-in. A3-pending accounts complete this flow like any other sign-in, so
  they can reach status and cancel.
- **Re-authentication.** When the app re-authenticates for account deletion,
  it sends its current bearer with the exchange. If the code belongs to a
  different account, the exchange returns
  `403 { "error": "differentAccount" }`, or `401` with the same body when the
  current bearer is no longer valid. The app keeps its current session. This
  is the only exchange reply other than `invalid_code`.

### 2.2 Apple token grant (iOS)

Apple asks apps to revoke Sign in with Apple tokens when an account is
deleted, and revocation needs a refresh token. On iOS the native sheet
returns an `authorizationCode` next to the identity token. Apple's code is
single-use and valid for five minutes, so the app sends it right after a
successful Apple sign-in (including A3 reauthentication), without waiting for
the reply.

```txt
app ──► POST /auth/native/apple/grant   Authorization: Bearer <session token>
        { "authorizationCode": "<code from the native sheet>" }
server ► POST https://appleid.apple.com/auth/token
         client_id=app.shaxda.play, client_secret=APPLE_NATIVE_CLIENT_SECRET,
         grant_type=authorization_code, code
       ◄ { refresh_token, id_token, access_token }
        checks id_token (Apple keys, aud=app.shaxda.play) and that its sub is
        the session owner's Apple account id
        stores the refresh token (§2.3); drops the access and ID tokens
     ◄ 204
```

- **Route.** It sits with the other native routes under
  `web/src/routes/auth/native/**`. It is a bearer-only endpoint: a request
  without a valid bearer session gets `401`, and a browser `Origin` other
  than the site's gets `403`. The body is exactly
  `{ "authorizationCode": string }` (strict Zod object, 1–512 characters).
  The owner always comes from the session.
- **Refusals.** If the owner has no `apple` provider row, or the `sub`
  differs from it, the route stores nothing and returns `403`. If Apple's
  exchange fails, it returns `502`. Every error body is
  `{ "error": "grant_failed" }` with `Cache-Control: no-store`.
- **Silence.** The app never shows a grant failure and never retries it. An
  account without a stored token falls back to the manual-revoke line on the
  deletion screens.
- **Pending accounts.** A3-pending owners may call it, like the other
  sign-in paths, so that a reauthentication refreshes the stored token.
- **Logs.** Only the outcome: `stored`, `sub-mismatch`, `exchange-failed`.
  Never the code, a token, an id or the `sub`.

### 2.3 Apple token retention and revocation

- An `apple` provider row keeps **only** its refresh token, in the existing
  `account.refresh_token` column, encrypted with `BETTER_AUTH_SECRET` as
  `{"c":"<client_id>","t":"<refresh token>"}`. No migration. Access tokens,
  ID tokens and the expiry fields stay empty, and Google keeps none at all.
- **Android** keeps the token that Better Auth's Apple callback already
  receives from the Services ID exchange (`client_id` `app.shaxda.play.signin`).
  **iOS** gets it from the grant (§2.2, `client_id` `app.shaxda.play`). Each
  iOS grant replaces the stored token. The callback stores one only when it
  creates the Apple row: a returning web or Android sign-in keeps the token
  already stored, because accounts are not updated on sign-in.
- A3 finalization revokes it with Apple's `/auth/revoke`, using the stored
  `client_id` and its client secret, before the finalize batch deletes the
  row ([A3 §3.5](../specs/a3-account-deletion.md#35-jobs)). A failed revoke
  never blocks the deletion. Log outcomes: `revoked`, `revoke-failed`.
- Client secrets are two founder-set Wrangler secrets: `APPLE_CLIENT_SECRET`
  (`sub` = the Services ID) and `APPLE_NATIVE_CLIENT_SECRET`
  (`sub` = `app.shaxda.play`). See `docs/ops/mobile-release-runbook.md`.

## 3. Server changes (L4)

1. Add Better Auth's `bearer()` plugin next to `sveltekitCookies`. Cookie
   sign-in on the website keeps working. `resolveAccountSession` already
   passes the request headers to Better Auth, so bearer sessions reach
   `locals.user` without further changes. Add a test that proves it.
2. Google accepts several audiences. Set `clientId` to the list
   `[GOOGLE_CLIENT_ID, ...GOOGLE_NATIVE_AUDIENCES]`. The first entry stays the
   website's client, so the website keeps signing in unchanged. The second
   entry is the new web client id (`sign-in-setup.md`), because the native
   Google SDK asks for ID tokens issued to that client. `GOOGLE_NATIVE_AUDIENCES`
   is a plain comma-separated variable in `wrangler.toml`, not a secret.
3. Add the Apple provider: `clientId` is the Services ID,
   `appBundleIdentifier` is `app.shaxda.play`, and the client secret is a JWT
   made from the `.p8` key. The founder sets `APPLE_CLIENT_SECRET` (or the
   key itself, if L4 generates the JWT) as a Wrangler secret. Agents never
   see it.
4. Keep the create hook that replaces the provider's name with a pending
   placeholder. Apple sends a name only on the first sign-in. Shaxda discards
   it as it does Google's.
5. Native requests send no `Origin` header. Better Auth's origin check and
   the identity route's origin check both allow a request without one. L4
   adds tests that a bearer request without `Origin` works and that a
   cross-origin browser request is still refused.

## 4. App rules (L4)

- Google uses `@react-native-google-signin/google-signin` with
  `webClientId` set to the new web client id, and `iosClientId` set to the
  iOS client id. Android picks its client from the package name and SHA-1.
- Apple on iOS uses `expo-apple-authentication` with a random nonce. Send the
  raw nonce to the server and its SHA-256 to Apple.
- After an iOS Apple sign-in, send `authorizationCode` to the grant route
  (§2.2) once, fire-and-forget. Never log or store the code.
- Apple on Android follows §2.1. Make the verifier with `expo-crypto`, keep
  it in memory only, and accept a `shaxda://auth` result only from the auth
  session the app opened.
- Store the session token only in `expo-secure-store`. It never goes in a
  URL query, a log, analytics, a room frame, or a crash report.
- On 401 the app clears the token and shows the signed-out state. Guest play
  needs no account.
- Never send a user id. The server derives every owner from the session.

## 5. Turnstile on mobile

Room creation verifies a Turnstile token in the game Worker. **Decision: keep
the server unchanged.** L3 gets the token from an invisible Turnstile widget
inside a `react-native-webview`:

- The WebView loads a small inline HTML page with `baseUrl` set to the web
  origin (`https://shaxda.app` in production, the local web origin in
  development). The site key and hostname allowlist stay as they are.
- The page posts the token back with `window.ReactNativeWebView.postMessage`.
  The app sends it as `turnstileToken` in the existing create request.
- The WebView is zero-sized and runs only when the player creates a room.
  If the widget needs interaction, L3 shows it in a sheet.
- Locally the game Worker bypasses Turnstile when no secret is set, as today.

Rejected alternatives: Cloudflare has no native Turnstile SDK, and replacing
Turnstile with Play Integrity or App Attest would change the server.

## 6. Tests L4 owes

These prove the contract. They do not change it.

- Better Auth 1.6 accepts ID tokens for each entry in the Google audience
  list and refuses any other audience. Apple accepts the
  `appBundleIdentifier` audience on iOS and the Services ID on Android.
- The Android Apple flow (§2.1) refuses a malformed challenge, a wrong
  verifier, a reused code and a code older than 60 seconds. It clears the
  browser's session cookie and never puts the token in a URL.
- The grant (§2.2) refuses a missing bearer, a foreign `Origin`, a body with
  extra fields, and a `sub` that belongs to another account. It stores only
  the encrypted refresh token, and the account hooks keep no other provider
  token. Finalization revokes with the stored `client_id` and finalizes
  whether the revoke succeeds or fails.
- Apple does not accept `localhost` return URLs. Run these tests locally
  against a mocked Apple provider. The founder checks the real flow on the
  preview domain.
