# What the Shaxda app and backend collect

This is a factual inventory derived from the code on `main` (commit `7cdd0b0`, 2026-12-08). It is the evidence base for:

- the legal review of `/legal` (`legal-copy-gloss.md`);
- the store privacy forms in `../store-forms/`.

Where the code does not settle a point, it is marked **unconfirmed** and listed in §10.

Scope:

- the Expo app (`mobile/`);
- the SvelteKit web Worker, which is the API backend (`web/`);
- the game Worker and its Durable Objects (`worker/`);
- the D1 schema (`packages/db/`).

The website's own browser features are noted only where they differ from the app.

## Summary

| Data                                          | Who                            | Why                                                       | Kept                                                                                                                                             |
| --------------------------------------------- | ------------------------------ | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Email address                                 | Account holders                | Account sign-in and ownership. Never shown, never mailed. | Account life + 7-day deletion grace; then replaced with a placeholder                                                                            |
| Provider user id (Google/Apple `sub`)         | Account holders                | Links the sign-in to the account                          | Account life; deleted at finalization                                                                                                            |
| Google profile-photo URL                      | Google accounts that choose it | Avatar                                                    | Account life; nulled at finalization                                                                                                             |
| Username (current and former)                 | Account holders                | Public identity                                           | Account life; released 30 days after deletion                                                                                                    |
| Session token, IP address, user agent         | Account holders                | Keeps you signed in                                       | 7 days, renewed daily; deleted on sign-out or deletion request. Expired rows are deleted nightly (auth.purge); IP and user agent stay until then |
| Guest id (random UUID)                        | Everyone who plays online      | Reconnects you to your room seat                          | On the device until uninstall; in the room up to ~60 min after last activity                                                                     |
| Guest display name                            | Guests online                  | Shown to the opponent                                     | In the room only                                                                                                                                 |
| Moves and results of account-vs-account games | Account holders                | History, replays, ratings                                 | Permanent; survives account deletion with the name replaced                                                                                      |
| Ratings and rating events                     | Rated players                  | Ratings and leaderboards                                  | Permanent; survives deletion                                                                                                                     |
| Board and stone choices                       | Account holders                | Cosmetic collection                                       | Account life; deleted with the account                                                                                                           |
| IP address (room creation)                    | Anyone creating a room         | Rate limits and abuse protection                          | 60 s to 70 min in the room coordinator                                                                                                           |
| IP and device signals (Turnstile)             | Anyone creating a room         | Bot check by Cloudflare                                   | Cloudflare's policy                                                                                                                              |
| Request logs                                  | Everyone using the backend     | Operations and debugging                                  | 7 days (Cloudflare Workers Logs)                                                                                                                 |
| Daily aggregate counters                      | Online games                   | Totals for operations                                     | Aggregates only, no identifiers                                                                                                                  |

The app has **no** analytics SDK, crash reporter, advertising SDK, advertising id, push notifications, location, contacts, camera, microphone or photo-library access, and no in-app purchases.

## 1. On the device

| Store                                          | Key                                                    | Contents                                                        | Removed when                                                 | Source                                           |
| ---------------------------------------------- | ------------------------------------------------------ | --------------------------------------------------------------- | ------------------------------------------------------------ | ------------------------------------------------ |
| Secure Store (iOS Keychain / Android Keystore) | `shaxda.session.v1.<host>`                             | Better Auth bearer session token                                | Sign-out, a 401 from the server, deletion request, uninstall | `mobile/src/auth/session.ts`                     |
| Secure Store                                   | `shaxda.room.guest.v1`                                 | Random UUID guest id                                            | Uninstall only                                               | `mobile/src/net/invite.ts`                       |
| AsyncStorage                                   | `shaxda:local-game:v1`                                 | The paused local game                                           | New game, uninstall                                          | `mobile/src/features/local/savedGame.ts`         |
| AsyncStorage                                   | `shaxda:learn:v1:*`                                    | Lesson progress                                                 | Uninstall                                                    | `mobile/src/features/learn/progress.ts`          |
| AsyncStorage                                   | `shaxda:sound-enabled:v1`, `shaxda:haptics-enabled:v1` | Switches                                                        | Uninstall                                                    | `mobile/src/feel/preferences.ts`                 |
| AsyncStorage                                   | `shaxda:collection:v1:<origin>`                        | SHA-256 of the session token, and the equipped board and stones | Overwritten on next sign-in; uninstall                       | `mobile/src/features/collection/equippedSkin.ts` |
| Cache directory                                | temporary PNG                                          | Share image                                                     | Deleted after the share sheet closes                         | `mobile/src/features/share/resultShare.ts`       |

AsyncStorage items are not cleared on sign-out. They hold no personal data, apart from a hash of a token that is no longer valid.

## 2. What the app sends, and to whom

### Sign-in (`mobile/src/auth/providers.ts`)

- **Google (both platforms).** `@react-native-google-signin/google-signin`, configured with no extra scopes. The default is `openid email profile`. The Google ID token is sent to `POST /api/auth/sign-in/social`.
  - The server keeps the email, the Google `sub` and the photo URL.
  - Google's display name is replaced at once with a `pending_…` placeholder, then with the chosen username.
- **Apple on iOS.** `expo-apple-authentication`, requesting **EMAIL only**. Apple may give a private-relay address. The ID token goes to the same endpoint.
- **Apple on Android.** A PKCE browser flow through `expo-web-browser` to `/auth/native/apple` (`web/src/routes/auth/native/apple/+server.ts`). Better Auth's default Apple scopes include the name; it is not stored.
- **Provider tokens.** The server nulls the provider access, refresh and ID tokens in the `account` row (`web/src/lib/server/auth/options.ts`).
- **Better Auth telemetry** is off (`telemetry: { enabled: false }`).

### Mobile API v1 (`web/src/routes/api/v1/`)

Signed-in calls with the bearer token:

- **`/me`:** email, username, avatar mode, Google photo URL, join date, and username suggestions made from the email's local part.
- registration, username change, avatar choice;
- deletion request and cancel;
- progress (titles and points computed from ratings);
- cosmetics (owned and equipped).

Without the token: leaderboards, player profiles, and the detail and replay of rated matches. Your own history (`/history`) and friendly-match detail need the token and are shown only to the players in them (`visibility: "participants"`).

### Online play

- **`POST /api/online/identity`** (web Worker). Returns a 90-second HMAC ticket holding user id, username, avatar and a single-use id. For quick match it adds the rating and rating deviation. Signed-in only.
- **`POST /rooms`** (game Worker). Carries the Turnstile token, the ticket if signed in, and the room options.
- **Room WebSocket.** The `joinRoom` frame carries the guest id, the ticket if signed in, and a display name of 1–40 characters. After that it carries moves.
- **Quick-match WebSocket.** `joinQueue` with a ticket, a ping every 30 s, and `cancelQueue`. Signed-in only.

### Turnstile

- **The app's widget** (`mobile/src/features/online/Turnstile.tsx`). A `react-native-webview` with `incognito`, shared cookies off, and navigation limited to `shaxda.app` and `challenges.cloudflare.com`. Cloudflare receives the IP and device or browser signals.
- **The server check** (`worker/src/turnstile.ts`). The Worker sends the token and the client IP to Cloudflare siteverify.

### Other

- **Avatars** load from `lh*.googleusercontent.com`. Google therefore sees the viewer's IP when a Google photo is shown. Whether expo-image keeps a disk cache is **unconfirmed**.
- **Share.** The image is made on the device and handed to the system share sheet; nothing is uploaded.
- **Clipboard.** Only the room code or invite link is copied.
- **Not sent by the app:** the X1a analytics. The daily activity heartbeat and local-game counters are website-only; a grep of `mobile/` finds no `/api/analytics` call.

## 3. Server storage: D1 (`packages/db/src/schema.ts`, `packages/db/migrations/`)

| Table                                                                       | Personal data                                                                                 | Retention                                                                                                                                                                              |
| --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `user`                                                                      | email, name (the username), image URL, avatar mode, created date, deletion fields             | Account life; scrubbed at finalization (§5)                                                                                                                                            |
| `account`                                                                   | provider id and provider `sub`; tokens nulled                                                 | Deleted at finalization                                                                                                                                                                |
| `session`                                                                   | token, IP (`cf-connecting-ip`), user agent, expiry                                            | 7-day expiry, renewed after 1 day. Deleted on sign-out and at the deletion request. Expired rows are deleted by the nightly auth.purge job; the row keeps IP and user agent until then |
| `verification`                                                              | OAuth state for web sign-in                                                                   | 10-minute expiry; expired rows deleted nightly (auth.purge)                                                                                                                            |
| `username_claim`                                                            | current and former usernames → user id                                                        | Former names redirect publicly. Released 30 days after deletion                                                                                                                        |
| `active_user_day`                                                           | daily HMAC token derived from the user id (website heartbeat only)                            | Pruned after 90 days                                                                                                                                                                   |
| `event_daily`                                                               | none (daily counters)                                                                         | Kept                                                                                                                                                                                   |
| `match`, `match_player`                                                     | move list, result, pieces left and captured, user id per seat (names are looked up when read) | Permanent. Saved only when **both** seats are accounts. Kept after deletion; the name is shown as a deleted member                                                                     |
| `player_rating`, `rating_event` and related                                 | user id, rating, rating deviation, results                                                    | Permanent; no foreign key to `user`, survives deletion                                                                                                                                 |
| `rating_admin_audit`, `rating_invalidation_log`, `rating_account_exclusion` | user id, free-text admin reason                                                               | Append-only; kept after deletion                                                                                                                                                       |
| `player_cosmetic`                                                           | owned and equipped boards and stones                                                          | Deleted with the account                                                                                                                                                               |

**Guest games** write no rows except the daily counters. A game with one guest seat and one account seat is not saved either.

## 4. Server storage: Durable Objects (`worker/src/`)

- **RoomCoordinator** (`room-coordinator.ts`)
  - Per-IP room-creation timestamps for a 60-second window. These are pruned only on the next write, so an entry can outlast 60 s while idle.
  - Active-room records for 70 minutes.
  - Limits: 10 creations per IP per minute, 5 active rooms per IP, 500 globally.
- **MatchRoom** (`match-room.ts`, `match-outbox.ts`)
  - Room state: seats, guest ids, display names, username snapshots, user ids for account seats, and moves.
  - An alarm deletes all storage 60 minutes after the last activity.
  - If an account match has not saved to D1 yet, the outbox retries for up to 72 hours or 77 attempts, then waits for an operator.
- **MatchmakingQueue** (`matchmaking-queue.ts`)
  - Queue entries (user id, rating, rating deviation) until disconnect or cancel.
  - Used ticket ids until expiry + 5 s; join records for 60 s; pair records for 24 h.
- SQLite-backed Durable Objects and D1 keep Cloudflare point-in-time restore data for 30 days (`cloudflare-checks.md` §4).

## 5. Account deletion (`packages/db/src/queries/account-deletion.ts`, `packages/db/src/jobs/accountDeletion.ts`)

1. **Request.** In the app: Adiga → Tirtir akoonkaaga. On the web: `/account/delete`, Google-only.
   - All sessions are deleted at once, and identity tickets stop being issued.
   - The due date is 7 days later.
2. **Cancel.** Sign in again with the same provider before the due date.
3. **Finalization** (scheduled `a3.finalize` job):
   - the email becomes `<uuid>@deleted.invalid`, the name `deleted`, the username and image NULL;
   - provider links and cosmetics are deleted.
4. **After finalization.**
   - **Kept:** saved matches, rating events and audit rows. They are keyed by the internal user id, which no longer leads to an email or provider id. The public name shows as _Xubin la tirtiray_ (Deleted member).
   - **Usernames:** held 30 days after finalization, then released.

## 6. Logging

- Both Workers set `observability.enabled = true`, so Cloudflare Workers Logs keeps every invocation, with request metadata, for 7 days (`cloudflare-checks.md` §3).
- Request URLs can contain usernames (`/api/v1/players/<username>`) and room codes.
- Whether the client IP and headers are stored in each log entry is **unconfirmed**; see §10.
- App code (`console.*`) logs room codes, match ids, pair ids and error class names. It does not log IPs, emails, user ids, tokens or display names.
- The app logs nothing remotely.
- No email is ever sent: there is no mail provider.

## 7. Third parties

| Party                   | Role                                                                             | Data                                                                                            |
| ----------------------- | -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Cloudflare              | Hosting, D1, Durable Objects, Turnstile, logs; Web Analytics on the website only | Everything the backend holds; Turnstile signals as its own controller for bot-model improvement |
| Google                  | Sign-in; serves profile photos                                                   | Sign-in exchange; viewer IP when a photo loads                                                  |
| Apple                   | Sign in with Apple                                                               | Sign-in exchange                                                                                |
| Expo / EAS              | Build service only; no runtime SDK that sends data                               | None at runtime                                                                                 |
| App Store / Google Play | Distribution                                                                     | Their own store data                                                                            |

Nothing is sold or shared for advertising. No data broker or analytics vendor is involved.

## 8. What is public

- username and the chosen avatar;
- rated record, statistics, the last 10 rated games, head-to-head and rating history on profiles;
- leaderboards;
- rated (Tartan) matches with full replays.

Friendly invite games between accounts are saved in the two players' own history and are not public (`web/src/routes/api/v1/matches/[id]/+server.ts`). Former usernames redirect to the current one.

## 9. Age and audience signals in the code

- No age gate.
- No child-directed mode.
- No chat or free text other than the username and the guest display name.
- No report or block feature.

## 10. Unconfirmed, and open engineering items

1. **Production build contents.** There is no `eas.json` in the repo, so it is unconfirmed that `expo-dev-client` is left out of release builds. Check before submission.
2. **Android merged manifest.** Libraries merge `READ_EXTERNAL_STORAGE` and `WRITE_EXTERNAL_STORAGE` (`maxSdkVersion 32`), `VIBRATE`, `INTERNET` and `ACCESS_NETWORK_STATE`. Check the release AAB for `com.google.android.gms.permission.AD_ID` (from Play services), and add `blockedPermissions` in `app.config.ts` if present.
3. **iOS privacy manifest.** `PrivacyInfo.xcprivacy` must declare the required-reason APIs, such as UserDefaults through AsyncStorage. Expo SDK modules ship their own; generate the Xcode privacy report from the archive to confirm.
4. **Workers Logs fields.** Inspect one production entry from each Worker.
5. **Expired sessions and verification rows.** Resolved: the nightly auth.purge job deletes them (migration 0014 indexes `expires_at`). Until the next run, an expired session row keeps its IP address and user agent.
6. **Restore after deletion.** No runbook step re-applies finished deletions after a D1 Time Travel restore.
7. **Coordinator IP pruning** is lazy. An alarm or bounded wording would make the "60 seconds" figure exact.
8. **expo-image disk cache** of Google avatars.

## 11. If ads ship (working assumption: Google AdMob)

> ⚠ **Not in the current build.** The founder decided on 2026-12-08 to add ad slots; the network and placement are not chosen. The privacy policy will need an advertising section before any ad SDK ships.

**What the Google Mobile Ads SDK adds**, per Google's disclosure pages read on 2026-12-08:

- the advertising id (IDFA on iOS with ATT permission; AAID and app set id on Android);
- the IP address, used to estimate approximate location;
- ad and app interactions (launches, taps, video views);
- diagnostics (crash logs, launch time, hang rate, energy use).

This data goes to Google for advertising, analytics and fraud prevention. Google is an independent partner here, not only Shaxda's service provider.

**Outline for the policy's advertising section** (for the lawyer):

1. That the app shows ads, and where. The website stays ad-free unless decided otherwise.
2. The ad partner (Google AdMob), with a link to Google's "How Google uses information from sites or apps that use our services".
3. The data the ads SDK collects, from the list above, and that Shaxda does not give it the account email, username or account id.
4. Personalised and non-personalised ads:
   - the consent message in the EEA, UK and Switzerland (a Google-certified CMP, e.g. UMP), and how to change the choice later;
   - on iOS, the App Tracking Transparency choice;
   - on Android, resetting or deleting the advertising id in device settings.
5. US state privacy rights, if the GPP message is used.
6. Children: no ads targeted at children, and the maximum ad content rating used.
7. How to report an inappropriate ad (App Store guideline 2.5.18).
8. Retention: the ad data is held by Google under its own policy.

The current copy says Shaxda uses no advertising (`adeegyada`, bullet 2). That sentence must change in the same release.
