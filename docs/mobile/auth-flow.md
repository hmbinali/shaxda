# Auth flow and Turnstile on mobile

Status: draft for integrator review (not frozen). Lane L4 builds sign-in and
the server changes. Lane L3 consumes the session and the Turnstile token.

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

The game Worker is unchanged. It still only verifies the HMAC ticket and
never sees the session token.

## 2. Endpoints

| Step                   | Request                                                                                                                                                                                                                                                                                                                             | Response                                                                      |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Google sign-in         | `POST /api/auth/sign-in/social` `{ "provider": "google", "idToken": { "token": "<id token>" } }`                                                                                                                                                                                                                                    | Session JSON. The `set-auth-token` response header carries the session token. |
| Apple sign-in, iOS     | `POST /api/auth/sign-in/social` `{ "provider": "apple", "idToken": { "token": "<identity token>", "nonce": "<raw nonce>" } }`                                                                                                                                                                                                       | Same as Google.                                                               |
| Apple sign-in, Android | Better Auth's normal redirect flow in a system browser (`expo-web-browser` auth session), started by `POST /api/auth/sign-in/social` `{ "provider": "apple", "callbackURL": "/api/v1/auth/native-return" }`. The return route hands the session token to the app through the `shaxda://auth` link. L4 adds that route and its test. | Session token in the app link fragment, never in a query string or log.       |
| Read the session       | `GET /api/auth/get-session` with the bearer header                                                                                                                                                                                                                                                                                  | Session or `null`.                                                            |
| Sign out               | `POST /api/auth/sign-out` with the bearer header                                                                                                                                                                                                                                                                                    | The app deletes the token from SecureStore whatever the response.             |
| Account state          | `GET /api/v1/me`                                                                                                                                                                                                                                                                                                                    | `meSchema` (incomplete, complete, or pending).                                |
| Online ticket          | `POST /api/online/identity` with the bearer header and the existing request body                                                                                                                                                                                                                                                    | The existing ticket response.                                                 |

Reauthentication for A3 deletion reuses the same sign-in call. The server
binds the returning session to the same account, as `api-v1.md` says.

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

## 6. Open items for L4

- Confirm in a test that Better Auth 1.6 accepts the Google audience list for
  ID-token sign-in, and the Apple `appBundleIdentifier` audience.
- Pick the Android Apple return route name; the one above is a placeholder.
