# Apple token revocation on account deletion — proposal

Status: **approved by the lead on 2026-12-08, with option A** (a second
pre-generated client secret, `APPLE_NATIVE_CLIENT_SECRET`). The contract
lives in [`auth-flow.md` §2.2–2.3](../auth-flow.md#22-apple-token-grant-ios),
the [A3 §3.5](../../specs/a3-account-deletion.md#35-jobs) amendment and the
retention rule in
[`v11a-accounts-runbook.md`](../../ops/v11a-accounts-runbook.md). Option B
(signing client secrets from the `.p8` in the Worker) stays a follow-up. The
grant route is `POST /auth/native/apple/grant` with the body
`{ "authorizationCode" }`, not `{ code }` as first proposed below.

## 1. What Apple asks (read 2026-12-08)

- **Offering account deletion in your app**
  (developer.apple.com/support/offering-account-deletion-in-your-app): apps
  that support Sign in with Apple _should_ revoke user tokens with the Sign in
  with Apple REST API. A deletion that takes a reasonable amount of time is
  acceptable, but the user must be told if it takes longer. It says nothing
  about grace periods.
- **TN3194, Handling account deletions and revoking tokens for Sign in with
  Apple** (published 2025-10-03): `/auth/revoke` is the only way to invalidate
  tokens without user interaction, and it needs a valid refresh token or access
  token. Apps should validate the authorization code at `/auth/token` at sign-in
  and store the token response securely. An app without a token must still
  delete the account, delete the user's data, and point the user to revoke
  access by hand. If nothing is revoked, Apple keeps the credential state
  `authorized`, so a later sign-in skips the first-time consent sheet.
- **Token revocation** (`POST https://appleid.apple.com/auth/revoke`,
  form-encoded): `client_id` (the App ID or Services ID _that the user
  authorized_), `client_secret` (the ES256 client-secret JWT), `token`, and
  `token_type_hint` = `refresh_token` | `access_token`. It returns `200` with no
  body when it revokes the token or the token was already invalid, and `400`
  with an error otherwise.
- **Token validation** (`POST https://appleid.apple.com/auth/token`): an
  authorization code is single-use and valid for **five minutes**. Exchanging it
  needs `client_id` and `client_secret`, plus `redirect_uri` only if the original
  request sent one (the native iOS flow sends none). The response holds
  `access_token` (1 hour), `refresh_token` and `id_token`.
- **App Review Guideline 5.1.1(v)**: apps that let users create an account must
  let them start deleting it inside the app. Apple's account-deletion support
  page and TN3194 add the Sign in with Apple revocation guidance.

App Review checks this, so we should revoke when it is possible and tell the
user how to revoke by hand when it is not.

## 2. Where we are

- **iOS** (`mobile/src/auth/providers.ts`): `Apple.signInAsync` returns
  `identityToken` and `authorizationCode`. Only the identity token reaches
  Better Auth (`/api/auth/sign-in/social`). The code is dropped, so we never
  receive a refresh token.
- **Android** (browser hop through `/auth/native/apple`): Better Auth's Apple
  callback exchanges the code with the Services ID and receives a refresh
  token. The `account.create.before` hook then sets it to `null`
  (`discardedProviderTokens` in `web/src/lib/server/auth/options.ts`).
- **A3 finalization** (`packages/db/src/jobs/accountDeletion.ts`) deletes the
  `account` rows in a fenced D1 batch and makes no network calls.

So deletion revokes nothing today, on either platform.

## 3. Proposal: keep only the Apple refresh token, revoke at finalization

### 3.1 What we store

- Keep **only the Apple refresh token**, in the existing `account.refresh_token`
  column of the user's `apple` row. Access tokens, ID tokens and every expiry
  field stay `null`. Google keeps discarding everything, as it does now.
- The value is encrypted at rest. `account.encryptOAuthTokens: true` is already
  on, so Better Auth encrypts it with `BETTER_AUTH_SECRET`; the iOS route in
  §3.2 uses the same `symmetricEncrypt`.
- Revocation needs the `client_id` the user authorized: the bundle id
  `app.shaxda.play` on iOS, the Services ID `app.shaxda.play.signin` on Android.
  We store it together with the token in the encrypted value
  (`{"c":"app.shaxda.play","t":"<refresh token>"}`). No migration, no new
  column.
- No reader other than the finalizer decrypts it. Public loaders already omit
  token fields.

### 3.2 How we get it

- **Android:** in `account.create.before` and `account.update.before`, keep
  `refreshToken` when `providerId === "apple"` and still drop the other four
  fields. That needs no request change.
- **iOS:** after a successful native Apple sign-in, the app sends the
  `authorizationCode` to a new bearer-only route,
  `POST /auth/native/apple/grant` (`{ code }`, Zod-validated, `no-store`).
  The route:
  1. requires the bearer session and gets the owner from it, never from the
     body;
  2. exchanges the code at `/auth/token` with `client_id=app.shaxda.play` and
     the bundle-id client secret;
  3. checks the returned `id_token` (Apple JWKS, `aud=app.shaxda.play`) and that
     its `sub` equals the owner's `apple` account id;
  4. writes the encrypted refresh token onto that row (overwriting any earlier
     one) and discards the access and ID tokens.

  A failed grant never fails sign-in. The account then has no token and falls
  back to §3.4. The code expires in five minutes, so the app calls the route
  right after sign-in, not later.

- A separate route keeps Better Auth's strict `idToken` body untouched and
  stays inside the auth paths the session owns.

### 3.3 When we revoke

At **finalization**, not at the request. During the seven-day grace period the
owner can cancel and keep playing (A3 F5). Revoking at request time would send
a cancelled owner through Apple's first-time consent sheet again and buys
nothing, because Apple accepts a deletion that takes reasonable time, and the
deletion screen already shows the due time.

- `runAccountDeletionJob` gains an optional `beforeFinalize(userId)` callback,
  so `packages/db` stays free of network calls. `web/src/worker/scheduled.ts`
  passes one that reads and decrypts the user's Apple refresh token and calls
  `/auth/revoke` with the stored `client_id` and `token_type_hint=refresh_token`.
- `200` (revoked, or already invalid) and `400 invalid_grant` both continue to
  the existing fenced batch, which deletes the `account` row and the token with
  it.
- Any other failure (network, `5xx`, `invalid_client`, a secret that cannot be
  decrypted after a `BETTER_AUTH_SECRET` rotation) **never blocks the
  deletion**: TN3194 says the account must still be deleted. The finalizer logs
  a counter-style warning, `a3AppleRevokeFailed`, with the error class only and
  no ids, and goes on. **Option for the lead:** skip that account for this run
  so the next minute tick retries it, and finalize anyway once it is 24 hours
  past due. This is more robust but adds state to the job, so I left it out of
  the smallest design.
- Cost: at most one `fetch` per finalized Apple account, within the existing
  25-account step.

### 3.4 Accounts without a token

These are accounts created before this lands, iOS sign-ins whose grant failed,
and tokens that cannot be decrypted. TN3194's fallback applies: delete the
data, which A3 already does, and tell the user how to revoke by hand. The
deletion screen (web and app) shows one more line when the account has an Apple
row: _Settings → [name] → Sign in with Apple → Shaxda → Stop using_.
This is new Somali copy in `packages/i18n`, marked for translation review.
Showing it to every Apple account is simpler and never wrong, so it does not
depend on whether we hold a token.

### 3.5 Client secrets (founder action, agents never see them)

Each `client_id` needs its own client-secret JWT (`sub` = that client id,
ES256, `kid` = the key id, `iss` = the team id, at most six months). Two
choices:

- **A (smallest code change):** a second pre-generated secret,
  `APPLE_NATIVE_CLIENT_SECRET` (`sub=app.shaxda.play`), next to the existing
  `APPLE_CLIENT_SECRET` (Services ID). The founder renews both at least every
  six months. Note that today's `APPLE_CLIENT_SECRET` already expires this way.
  When it lapses, Android Apple sign-in breaks.
- **B (less ops):** store the `.p8` as one Wrangler secret plus the key id and
  team id as plain vars. The Worker signs short-lived client secrets with
  WebCrypto for both client ids, and nothing needs renewing. This changes how
  the existing Apple secret is set.

I recommend **A for launch** (smallest change, the founder already knows the
procedure) and **B as a follow-up**. A calendar reminder for the renewal belongs
in the runbook either way.

### 3.6 Not in scope (possible follow-ups)

- Apple's server-to-server notifications (`consent-revoked`,
  `account-delete`): optional per TN3194. Without them, a user who stops using
  Apple ID in Settings keeps the Shaxda account until they delete it.
- The iOS `credentialRevokedNotification` sign-out.
- TN3194's daily refresh-token validation: a best practice, not a requirement.

## 4. Documents and tests that change with it

- `v11a-accounts-runbook.md`: change the retention rule to "the hooks clear
  every provider token except the Apple refresh token, kept encrypted until
  deletion finalizes". The preview retention query expects a non-null
  `refresh_token` only on `apple` rows.
- `a3-account-deletion.md` §3.5: the finalize step revokes Apple tokens before
  the batch (§3.3). The lead decides whether this needs a spec-change note,
  since A3 is frozen.
- `packages/i18n` `legal.so.ts`: the privacy text says that an encrypted Apple
  sign-in token is kept until deletion, so that it can be revoked. Marked for
  translation review.
- `docs/mobile/auth-flow.md`: the iOS grant call after sign-in.
- Tests (web, local mocks only, no real Apple calls): the hooks keep only the
  Apple refresh token; the grant route refuses a missing bearer, a foreign
  Origin, a code whose `sub` belongs to someone else, and a replayed code; the
  finalizer revokes with the right `client_id` and finalizes on `200`, on
  `400`, and on a network failure; the scheduled run never sends a token or id
  to logs. Mobile: the grant call fires after an iOS Apple sign-in and its
  failure leaves the user signed in.

## 5. What I need from the lead

1. Approve the design: refresh token only, encrypted, revoked at finalization,
   never blocking deletion.
2. Pick the client-secret option (A or B) and confirm that the founder sets the
   secret.
3. Decide whether the A3 and runbook edits ride with the implementation or go
   first as a docs commit.
