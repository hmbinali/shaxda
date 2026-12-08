# Mobile JSON API v1

Status: frozen in M0 (2026-12-06). A change after the freeze is a contract-change commit that the integrator approves, and every lane rebases onto it. Additive response fields follow the versioning rules below.

The web Worker serves JSON under `/api/v1/`. L5 implements the HTTP routes. Until they land, the app builds against the fixtures. See the [mobile lane table](fable-5.2-mobile-prompt.md#parallel-lanes-after-m0-one-worktree-and-one-session-each) and the [V2 access matrix](../specs/v2-contracts.md#5-access-matrix).

## Authentication and access

The app sends `Authorization: Bearer <session-token>` to the web Worker. Better Auth resolves the session. Store the session token in SecureStore. Keep it out of URLs, logs, queue frames, and room traffic.

- **public** permits a signed-out read. Match visibility and the private profile card still depend on the viewer.
- **session** reads the caller's session state. Registration accepts an incomplete account. A missing session returns 401, except on the R3 standing route, which defines a signed-out response.
- **owner** derives the account from the verified session on every read or mutation. History, settings changes, and progress require an active complete account. The deletion routes also admit incomplete and pending owners.

A username in a path selects a public profile. The server compares internal ids for participation and ownership. No request accepts a user id. All personal responses and errors use `Cache-Control: private, no-store`. Only successful session-independent leaderboard pages can be shared. R3 pages have a 55-second edge TTL. G1c period boards use the TTLs below. Their body and headers must be identical for every viewer.

## Wire format and versioning

Import `endpoints` and `responseFixtures` from `@shaxda/shared/api`. Each descriptor names its request components, strict response, tolerant reader, and status/code pairs. Fixture keys equal endpoint ids. Each request has strict `params`, `query`, and `body` schemas. For a component with no inputs, validate an empty object. A GET has no wire body. Send mutation bodies as JSON. Times are epoch milliseconds. The app localizes display values in Somali.

Within v1, new response fields must be additive. Cached readers strip unknown keys, including nested keys, and validate known values. A new required request field, a removed or retyped field, a changed meaning, or a new unrecognized response variant requires `/api/v2/`.

## Errors

The envelope is `{ "error": { "code": "match-not-found" } }`. An optional `message` is diagnostic. Clients select local copy by machine code. A code unknown to the client uses its generic error copy. The registry lists the errors per operation. Invalid input normally returns 400. A storage failure returns 503. A failed section read follows its spec's unavailable state where defined.

Malformed ids, unknown matches, missing seats, and a friendly match requested by a nonparticipant all return the same 404, envelope, and headers. Run the H2 access check before reading replay, stats, or ratings. A pending session acts as signed out on public reads. A missing, incomplete, pending, or deleted profile returns 404. For a match involving a neutral account, send only `{ "kind": "neutral" }` for its participant identity. Keep its result and seat totals.

## Pagination

Both lists accept `cursor` and an integer `limit` from 1 through 50. Return `nextCursor: null` at the end. Pass a returned token unchanged to the next request with the same filter. Each page reflects the data at read time.

- **History** defaults to 20. Order by `ended_at DESC, match_id DESC`. Use H2's base64url encoding of `ended_at:match_id` and its six filters. A malformed cursor starts page one. An unknown filter becomes `all`. The first page includes the unfiltered summary and its 20 most recent outcomes, newest first. Later pages return `summary: null`.
- **Leaderboard** defaults to 50 on mobile. R3's web page reads 100. Use the R3 base64url JSON tuple `[1, fullPrecisionRating, boardKey]`, at most 96 characters. A malformed token is a 400. The order is rating descending, then the non-identifying board key ascending. Count the rows ahead to assign the first rank.

## Endpoints

The request column names the exported descriptor containing the three Zod schemas. The response column names the strict writer. Use the same descriptor's `read` schema on the app.

| Method | Path                               | Auth    | Request               | Response                         | Spec                               | Server → consumer |
| ------ | ---------------------------------- | ------- | --------------------- | -------------------------------- | ---------------------------------- | ----------------- |
| GET    | `/api/v1/me`                       | session | `emptyRequest`        | `meSchema`                       | PRD §17.3, A3 §3.3                 | L5 → L4           |
| POST   | `/api/v1/me/registration`          | session | `registrationRequest` | `usernameSavedSchema`            | PRD §17.3, §25 V1.1-A              | L5 → L4           |
| PATCH  | `/api/v1/me/username`              | owner   | `usernameRequest`     | `usernameSavedSchema`            | PRD §17.3, §25 V1.1-A              | L5 → L4           |
| PATCH  | `/api/v1/me/avatar`                | owner   | `avatarRequest`       | `avatarSavedSchema`              | PRD §17.3, §25 V1.1-A              | L5 → L4           |
| GET    | `/api/v1/me/deletion`              | owner   | `emptyRequest`        | `deletionStatusSchema`           | A3 §3.3, §4.2                      | L5 → L4           |
| POST   | `/api/v1/me/deletion`              | owner   | `deletionRequest`     | `deletionRequestedSchema`        | A3 §3.3, §4.1                      | L5 → L4           |
| POST   | `/api/v1/me/deletion/cancel`       | owner   | `emptyRequest`        | `deletionCancelledSchema`        | A3 §4.4                            | L5 → L4           |
| GET    | `/api/v1/history`                  | owner   | `historyRequest`      | `historySchema`                  | H2 §3.1–3.4                        | L5 → L6           |
| GET    | `/api/v1/matches/:id`              | public¹ | `matchRequest`        | `matchDetailSchema`              | H2 §3–5, H3 §3.1, H4 §4.3, R2 §4.5 | L5 → L6           |
| GET    | `/api/v1/matches/:id/rating`       | public¹ | `matchRequest`        | `matchRatingViewSchema`          | R1 §3.3, §5, R2 §4.5               | L5 → L3, L6       |
| GET    | `/api/v1/players/:username/rating` | public  | `playerRequest`       | `playerRatingWithProgressSchema` | R1 §3.3, G1 §3.4                   | L5 → L3, L6       |
| GET    | `/api/v1/players/:username`        | public² | `profileRequest`      | `profileSchema`                  | R4 §3.2–3.5, R5 §3.2, G1 §3.4      | L5 → L4, L6       |
| GET    | `/api/v1/leaderboard`              | public  | `leaderboardRequest`  | `leaderboardSchema`              | R3 §3.1–3.4, R5 §3.3, G1 §3.4      | L5 → L6           |
| GET    | `/api/v1/leaderboard/me`           | session | `emptyRequest`        | `standingSchema`                 | R3 §3.5, R5 §3.3                   | L5 → L6           |
| GET    | `/api/v1/leaderboard/active`       | public  | `emptyRequest`        | `mostActiveSchema`               | R3 §4.6 (Should)                   | L5 → L6           |
| GET    | `/api/v1/leaderboard/points`       | public  | `periodPointsRequest` | `periodBoardSchema`              | G1 §3.4–3.5, §4.4–4.5, §6          | L5 → L6           |
| GET    | `/api/v1/leaderboard/points/me`    | owner   | `periodPointsRequest` | `ownerPeriodPointsSchema`        | G1 §3.4–3.5, §4.5, §5–6            | L5 → L6           |
| GET    | `/api/v1/me/progress`              | owner   | `emptyRequest`        | `progressSchema`                 | G1 §3.4, §4.5, §5 (G1a)            | L5 → L3, L4, L6   |
| PUT    | `/api/v1/me/cosmetics`             | owner   | `cosmeticsRequest`    | `cosmeticsSavedSchema`           | G1 §3.4, §4.2, §4.5                | L5 → L6           |
| POST   | `/api/v1/reports`                  | owner   | `reportRequest`       | `reportReceivedSchema`           | UGC safety §4, §7                  | L5 → L3, L4, L6   |
| GET    | `/api/v1/me/blocks`                | owner   | `emptyRequest`        | `blockListSchema`                | UGC safety §5, §7                  | L5 → L3, L4, L6   |
| PUT    | `/api/v1/me/blocks/:username`      | owner   | `blockRequest`        | `blockSavedSchema`               | UGC safety §5, §7                  | L5 → L3, L4, L6   |

¹ Rated matches are public, including held, pair-capped, or invalidated games. A friendly match requires an active participant session. Both match routes use the same access decision and always use `no-store`.

² The profile response is always `private, no-store`. Everyone sees the same public record. Only the server sets `isOwner`. The private head-to-head card uses the session and the resolved target. A current username alias redirects the profile with 302 and `no-store`, preserving the days selection. Aliases of pending and final accounts return the unknown-profile 404. The compact player-rating route looks up the current username only.

## Response rules

- **Account.** An incomplete owner gets registration suggestions and an avatar preview. A complete owner gets private settings, including email, join time, and the next eligible username change. Registration claims the normalized username and selected avatar together. The first confirmation starts the 30-day rename cooldown. A pending owner gets only the pending state and due time. Public identity contains only the current username and chosen avatar.
- **Deletion.** Confirm with the normalized username or, for an incomplete account, its trimmed case-insensitive email. Send `acknowledge: "on"` as A3 specifies. The session must be less than 15 minutes old. Reauthentication must bind the returning session to the same account on the server. A successful request revokes sessions and stops new identity tickets. A repeat request returns the stored due time. After signing in again the owner may cancel strictly before that time. Cancelling an already active request succeeds. At or after the deadline return `tooLateToCancel`.
- **Match.** Detail includes the two seat outcomes, pieces left and captures, start and first advantage, ending, and viewer seat. A ready H3 replay carries the validated compact actions and version pair `(1, 1)`. Check H1's stored byte limit, starting seat, and action count. L6 builds positions `0..N` on the device. H4 returns captures, jare, repeated jare, movement turns, and comeback for each seat. An unavailable replay or stats panel leaves the rest of detail readable.
- **Ratings.** For processed matches the R1 view supplies both seats' rounded before/after ratings, displayed difference, and provisional flag. Held and pending matches have no deltas. Skipped matches carry the reason. R2 consent and rematch votes stay on the room socket. The match's agreed rated flag sets its visibility independently of the rating decision.
- **Profile.** Public numbers, form, chart, and Shaxda aggregates count processed rated events only. The ten most recent rated matches also show pending, held, pair-capped, and invalidated results with their labels. Missing stats on any included game yield `incomplete` with a count. The chart accepts `days=7|30|90` and defaults to 30 for missing or invalid values. Use one `asOf` for the record and chart. Send at most 99 event points plus the start. A failed chart or card read yields `unavailable` for that section.
- **Head-to-head.** Return the card only for an active complete viewer on another active player's profile. Count all shared saved games, split by their rated flag. Return the latest shared result from the viewer's side. Friendly games occur only in that pair's card and the participants' private records. Signed-out, incomplete, pending, and self views have `headToHead: null`.
- **Leaderboard.** List active complete accounts with at least ten processed rated games, effective RD at most 110, a processed game within 90 days, and no exclusion. The private standing gives up to three neighbors on each side or ordered reasons for being unranked. Signed-out and pending sessions get `status: "signedOut"`. Only the pending owner's private account state includes its due time. The optional seven-day most-active list counts processed games and returns up to 20 accounts.
- **Period boards.** Both GETs require exactly one `period` of `day`, `week`, or `month`. Invalid input returns 400 `invalid-request`. The server clock selects the current half-open EAT period. The public board returns `{ period, startMs, endMs, asOf, rows }` with up to 100 rows of `{ rank, username, avatar, title, dhibco, games }`. The selected `avatar` contains `mode`, `imageUrl`, `color`, and `initial`. A correction rebuild serves the last published rows with the header `X-Shaxda-Period-Board-State: ratings-updating` for R3's maintenance note. The edge TTL is at most 55, 300, or 900 seconds respectively and ends at the period boundary. With progression off, the public board returns an uncached empty list with `X-Shaxda-Period-Board-State: disabled` so a signed-out client can hide the filters. During ordinary play the header is absent. The active complete owner's private response is `{ dhibco, games }`, including zeros for an empty period and totals for an excluded owner. With progression off, it returns 403 `progressionDisabled`.
- **Progression.** When enabled, profile and rating carry `title`, `dhibco`, `level`, and `equipped` together. Ranked leaderboard rows gain `title`. Owner progress includes the private first name and next threshold. All three player reads return the saved board and stones, defaulting to `asal` and `qori` when no choice exists. After a level correction, each locked item reads as the highest unlocked item of its kind. The saved choice returns if the level recovers. With progression off, public responses omit the progression fields. Owner progress keeps `progressionV`, `firstName`, `asOf`, level 1, and the base set. Absence of `dhibco` distinguishes it from a new player with zero points. [G1 §4.2–4.5](../specs/g1-progression.md#42-equipping)
- **Equip.** Send exactly `{ board, stones }` using the catalog ids. A successful PUT returns `200 { equipped: { board, stones } }`. Repeating it preserves the saved pair and its timestamp. A locked item returns `403 cosmeticLocked`. With progression off, an active owner's PUT returns `403 progressionDisabled`. Both failures preserve the saved pair. The common owner errors also apply.
- **Names.** `register` and `changeUsername` also return `400 reserved` for a name the shared name filter rejects (`isNameAllowed`). Existing names keep resolving. The room drops a filtered guest display name without an error. [UGC safety §3](release/ugc-safety.md#3-name-filter)
- **Reports.** Send `{ target, context, reason }`. The target is `{ kind: "account", username }` or, inside a room only, `{ kind: "guest", displayName, roomCode }`. There is no free text. The server resolves the username like the profile route: a current alias works, and a retired or unknown name returns `404 player-not-found`. Reporting yourself returns `400 cannot-report-self`. A repeat open report on the same account returns `200 { received: true }` without a second record. More than 10 reports in 24 hours returns `429 report-limit`. Guests and signed-out players report by email. [UGC safety §4](release/ugc-safety.md#4-report-a-player)
- **Blocks.** `GET` lists the current usernames the owner blocks, at most 200, in username order. `PUT /api/v1/me/blocks/:username` with `{ blocked: true }` or `{ blocked: false }` is idempotent both ways and returns `{ username, blocked }` with the current username. Unblocking a name that no longer resolves succeeds. Blocking yourself returns `400 cannot-block-self`, an unknown name `404 player-not-found`, and a 201st block `409 block-limit`. The app enforces a block: it hides the name, declines rematches and leaves a room the blocked account joins. The server shares a block with nobody. [UGC safety §5](release/ugc-safety.md#5-block-a-player)

## Existing auth and game transports

These use their own contracts outside the v1 endpoint registry.

| Method            | Path                       | Caller and purpose                                                                                                                                        |
| ----------------- | -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| POST              | `/api/auth/sign-in/social` | L4 sends the native Google or Apple ID token to Better Auth. The provider token is used only for sign-in or reauthentication.                             |
| GET               | `/api/auth/get-session`    | L4 asks Better Auth for the current session.                                                                                                              |
| POST              | `/api/auth/sign-out`       | L4 ends the current session and clears its stored token.                                                                                                  |
| GET               | `/auth/native/apple`       | L4, Apple on Android only. The system browser starts Apple sign-in with the app's PKCE challenge. See [auth flow §2.1](auth-flow.md#21-apple-on-android). |
| GET               | `/auth/native/return`      | L4. Better Auth's callback lands here and redirects to `shaxda://auth` with a one-time code.                                                              |
| POST              | `/auth/native/exchange`    | L4. The app trades the code and its verifier for the session token.                                                                                       |
| GET               | `/api/online/identity`     | L3 reads online identity status. K1 §3.1 adds the optional quick-match flag. A3 blocks pending accounts.                                                  |
| POST              | `/api/online/identity`     | L3 obtains a 90-second ticket scoped to create, join, or reconnect. Join and reconnect bind a room code. L7 requests the K1 queue scope here.             |
| WebSocket upgrade | `/queue/ws` (game Worker)  | L7 implements and consumes K1 §3.2. The first frame is `joinQueue` with the queue ticket and disclosure version. Entry consents to rated play.            |

The queue accepts `cancelQueue` and `ping`. It sends `queueStatus`, `matched`, `queueError`, and `pong`. A matched player obtains a room join ticket and joins the assigned room. Tickets travel in the first join frame. The queue URL has no ticket. L7 owns queue behavior and its dedicated frame family. The K1 queue action and queue-frame schemas are specified but absent from the current shared package. The exported `quickMatchSocket` points to the existing ticket response and room handoff schemas. Room frames still use `clientMessageSchema` and `serverMessageSchema`. See [K1 §3](../specs/k1-quick-match-queue.md#3-contracts) and [the room protocol](../specs/v2-contracts.md#6-protocol-additions).

## Reserved, not frozen

| Milestone | Reserved surface                                                                    |
| --------- | ----------------------------------------------------------------------------------- |
| G1d       | The app renders profile and result share images locally. G1d defines no HTTP route. |

These reservations have no request or response schemas in the registry. See [G1 §8](../specs/g1-progression.md#8-milestones).
