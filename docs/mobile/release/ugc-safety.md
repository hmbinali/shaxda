# UGC safety: name filter, report, block, operator review

Status: **proposal, waiting for the lead's sign-off** (2026-12-08). Nothing below
is built yet. Section 7 is a contract-change proposal for Mobile API v1.

## 1. Why this exists

Players see each other's chosen names in five places: public profiles, the
leaderboard and period boards, match history and detail, online-room seats
(account usernames), and invite-room seats (guest display names). Names are
the only user-generated content in Shaxda: there is no chat, no free text and
no uploads. Avatars are a fixed initial or the Google photo.

The store forms therefore answer "user-generated content: yes", and the app
today has no filter, no report, no block and no way to act on a report. App
Review can reject on guideline 1.2 for that alone.

## 2. What the stores require today

### Apple, App Review Guideline 1.2 (page "Last Updated: October 16, 2026")

Apps that let users contribute content "must include":

1. a method for filtering objectionable material from being posted to the app;
2. a mechanism to report offensive content and timely responses to concerns;
3. the ability to block abusive users from the service;
4. published contact information so users can easily reach you.

The same section makes the developer responsible for removing violating
content; failing to remediate after notice can count against the Developer
Code of Conduct. Guideline 1.5 also asks that the app and its Support URL give
an easy way to contact the developer. Source:
<https://developer.apple.com/app-store/review/guidelines/#user-generated-content>.

### Google Play, User Generated Content policy

Source: <https://support.google.com/googleplay/android-developer/answer/9876937>
(no date on the page; read 2026-12-08). Apps with UGC must:

- have users accept terms of use or a user policy **before** they create UGC;
- define objectionable content and behaviour in those terms and prohibit it;
- run moderation that is "robust, effective, and ongoing" and fits the kind of
  UGC hosted;
- provide an in-app system to report and block objectionable UGC and users,
  and act on UGC or users where appropriate. Public UGC apps need in-app
  reporting of users and content and in-app blocking of users; 1:1 interaction
  needs in-app blocking;
- not "continually fail to address user complaints".

The age-rating questionnaires (Apple's and IARC) must answer the UGC and
user-interaction questions accurately; this design does not change those
answers, it makes "yes" defensible.

### What that means for Shaxda's names

| Requirement                            | Shaxda answer in this design                                                                  |
| -------------------------------------- | --------------------------------------------------------------------------------------------- |
| Filter before posting (Apple)          | §3: server-side blocklist at registration, rename and guest room join                         |
| Report + timely response (Apple, Play) | §4: in-app report on profiles and in rooms, stored in D1; §6 operator queue; published SLA    |
| Block abusive users (Apple, Play)      | §5: in-app block; hides the name, stops rematches and room joins with them                    |
| Act on users (Apple, Play)             | §6: operator force-rename and suspend                                                         |
| Published contact (Apple 1.2, 1.5)     | §6.4: `hi@shaxda.app` in the report sheet, Adiga tab and `/legal#xiriirka`                    |
| Terms accepted before UGC (Play)       | §6.5: one consent line at registration and above the guest-name field, linking `/legal`       |
| Objectionable content defined (Play)   | Already in `/legal#isticmaal-fiican` (offensive, threatening, hateful or impersonating names) |

## 3. Name filter

### 3.1 Where it runs

One pure function in `packages/shared/src/account/name-filter.ts`:

```ts
export function isNameAllowed(value: string): boolean;
```

It runs **on the server** at every point where a name enters the system:

| Entry point                                     | Server                              | Rejection                                       |
| ----------------------------------------------- | ----------------------------------- | ----------------------------------------------- |
| `POST /api/v1/me/registration`, web `/register` | web Worker (body schema refine)     | existing `400 reserved`                         |
| `PATCH /api/v1/me/username`, web `/account`     | web Worker (body schema refine)     | existing `400 reserved`                         |
| `createRoom` / `joinRoom` `displayName`         | game Worker `assignGuestSlot`       | name dropped; seat shows the default seat label |
| Account seat in a room                          | none needed: the name comes from D1 | already filtered at registration                |

The app and web run the same function before sending so the user sees why
(Somali copy for the existing `reserved` code, and a new local message under
the guest-name field). The server never trusts that check.

Two deliberate choices:

- **Not inside `validateUsername`.** That function also routes profiles
  (`mobile/app/u/[username].tsx`) and resolves aliases. Folding the filter in
  would 404 existing accounts whose names the filter later catches, instead of
  letting the operator rename them. The filter is applied only where a name is
  _chosen_.
- **Reuse the `reserved` error code.** Register and rename already return
  `400 reserved`, and the app already has copy for it. No new code, so no
  contract change for the filter. The copy changes from "reserved" to "this
  name is not allowed" (`Magacan lama oggola`), which covers both cases.
- **Guest names are dropped, not refused.** A protocol error code would be a
  room-protocol change. Dropping the name falls back to the seat label the
  room already shows when a guest sends no name.

### 3.2 How it matches

Names are short, so a list plus normalisation is enough; there is no need for
a model or a service.

1. NFKD, strip combining marks, lowercase.
2. Map look-alikes: `0→o 1→i 3→e 4→a 5→s 7→t @→a $→s !→i`, Cyrillic and
   Greek letters that look Latin.
3. Split into tokens on anything that is not a letter (`_`, digits, spaces,
   punctuation), then also build the joined form with separators removed.
4. Collapse runs of the same letter to one (`fuuuck → fuck`) in a second pass.
5. Reject when
   - a **stem** (long, unambiguous term) occurs anywhere in the joined form; or
   - a **token** (short or ambiguous term) equals a whole token.

The whole-token list exists to avoid false positives. Example: Somali `siil`
is vulgar, but `siilaanyo` is a common name and a former president's
nickname, so `siil` must be token-only.

### 3.3 Lists

- **English:** common profanity, sexual terms, and slurs (racial, ethnic,
  religious, homophobic, ableist). Roughly 80 entries.
- **Somali:** vulgar and sexual terms (for example `wasmo`, `qaxbad`,
  `dhillo`), insults aimed at a group (clan, religion, sexuality), and
  impersonation words (`maamule`, `maamulka`). About 40 entries to start.
- **Impersonation:** the existing `RESERVED_USERNAMES` plus `staff`,
  `moderator`, `shaxda_*`, `official*`.

The Somali list is marked `TODO(translation-review)` and goes to the same
fluent reviewer as `somali-review/`. Mild insults (`doqon`, `nacas`) stay
allowed; the filter aims at abuse, not banter. Clan names themselves are not
blocked, since they are ordinary parts of names; slurs about them are.

The list ships inside the app bundle (it is in `@shaxda/shared`). That is
acceptable: anyone can type the words anyway, and the server is the authority.

### 3.4 Names that already exist

The filter does not touch stored names. A small operator script lists current
usernames the new filter would reject, for a one-off review through §6.
Guest names live only in rooms, so they expire on their own.

## 4. Report a player

### 4.1 Where

- **Profile** (`/u/[username]`, not your own): a plain `Ka warbixi` button.
- **Online room and result screen**: under the opponent's seat, a plain
  `Ciyaaryahankan` button opens a native action sheet: `Ka warbixi`,
  `Xannib`, `Jooji`.
- Reason sheet: `Magac aan habboonayn` (name), `Dhaqan xun` (behaviour, such
  as stalling or abuse through names), `Wax kale` (other). No free text, so
  the report itself creates no new UGC.

### 4.2 Who can report

Signed-in complete accounts use the API. Guests and signed-out players get the
same sheet, but it opens a `mailto:hi@shaxda.app` draft with the room code and
reported name in the subject. That keeps the API owner-only, so it can be
rate-limited per account without a new IP rate-limit binding.

### 4.3 What is stored (D1, migration `0013`)

```sql
CREATE TABLE player_report (
  id               INTEGER PRIMARY KEY,
  reporter_user_id TEXT    NOT NULL,             -- private
  target_user_id   TEXT,                          -- NULL for a guest seat
  target_name      TEXT    NOT NULL CHECK (length(target_name) BETWEEN 1 AND 40),
  context          TEXT    NOT NULL CHECK (context IN ('profile','room')),
  room_code        TEXT,                          -- room reports only
  reason           TEXT    NOT NULL CHECK (reason IN ('name','behaviour','other')),
  status           TEXT    NOT NULL DEFAULT 'open'
                   CHECK (status IN ('open','dismissed','actioned')),
  created_at       INTEGER NOT NULL,
  resolved_at      INTEGER,
  resolved_by      TEXT
);
CREATE INDEX player_report_open_idx     ON player_report (status, created_at);
CREATE INDEX player_report_reporter_idx ON player_report (reporter_user_id, created_at);
CREATE UNIQUE INDEX player_report_dedupe_idx
  ON player_report (reporter_user_id, target_user_id) WHERE status = 'open' AND target_user_id IS NOT NULL;
```

- `target_name` is a snapshot, so the operator sees the name as reported even
  after a rename. It is what the reporter saw, never a free-text field.
- A repeat open report on the same account is a no-op success (dedupe index).
- **Rate limit:** at most 10 reports per reporter per rolling 24 hours,
  counted with `player_report_reporter_idx`. The 11th returns `429
report-limit`.
- Retention: resolved reports are deleted after 180 days by the existing jobs
  path; A3 finalisation deletes rows where the account is the reporter, and
  keeps rows where it is the target until resolved. `/legal` gains one line
  (Somali review required).

## 5. Block a player

### 5.1 Storage (same migration)

```sql
CREATE TABLE player_block (
  blocker_user_id TEXT    NOT NULL,
  blocked_user_id TEXT    NOT NULL,
  created_at      INTEGER NOT NULL,
  PRIMARY KEY (blocker_user_id, blocked_user_id),
  CHECK (blocker_user_id <> blocked_user_id)
) WITHOUT ROWID;
```

Cap: 200 blocks per account (`409 block-limit`). Blocks are private: neither
player is told, and the blocked player sees no difference except that games
with the blocker do not happen.

### 5.2 What blocking does

The app fetches `GET /api/v1/me/blocks` (current usernames of blocked
accounts) when it opens a room, profile, leaderboard or history, and keeps it
in memory for the session.

| Surface                       | Effect for the blocker                                                                                                            |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Room before start             | A blocked account takes the other seat: the app shows `Ciyaaryahan la xannibay`, leaves the room, and says why.                   |
| Room during or after a game   | Blocking from the action sheet sends `rematch decline`, leaves the room, and hides the name.                                      |
| Rematch                       | Never offered or accepted with a blocked account; any incoming offer is auto-declined.                                            |
| Invite                        | Invites are codes the blocker shares out of band. A blocked account using a code gets the "room before start" path above.         |
| Profile, leaderboard, history | The name renders as `Ciyaaryahan la xannibay`; the profile shows `Waad xannibtay` with `Ka qaad xannibaadda`.                     |
| Quick match (off at launch)   | Not covered here. Before K1 turns on, the queue ticket should carry blocked-pair hashes so the queue never pairs them. Follow-up. |

**Guests.** A guest has no lasting identity, so blocking a guest seat means:
hide the name, decline the rematch, leave the room. They cannot reach the
blocker again without a new code from the blocker.

**Why the game Worker does not enforce blocks.** The Worker may not read
account tables (AGENTS.md) and tickets have a 1,024-byte bound, so the block
list cannot travel with a join ticket. Client enforcement fully meets
"block abusive users from the service" for invite rooms, because the blocker
is the only one who can admit the other player. Quick match is the case that
needs server help, noted above.

## 6. Operator path

### 6.1 Review page: `/admin/reports` (web Worker)

Uses the existing `requireAdmin` and `ADMIN_USER_IDS`. Server-rendered, plain,
Somali like `/admin/stats`.

- Lists open reports grouped by target: current username (or guest name and
  room code), report count, reasons, first and last time.
- Actions per target, each a form POST with CSRF protection from SvelteKit:
  - **Dismiss**: marks the target's open reports `dismissed`.
  - **Force rename**: sets the username to `ciyaaryahan_<6 random>`, retires
    the old name, and clears the rename cooldown so the player can choose a
    new name at once. Marks reports `actioned`.
  - **Suspend / lift**: see 6.2. Marks reports `actioned`.
- Every action appends to `moderation_action` (append-only: id, operator id,
  target id, action, report ids, created_at).

Retiring a name: `username_claim` gains `retired_at INTEGER` (same migration).
A retired claim still blocks reuse but no longer redirects as an alias, so
the old name stops resolving at once (`resolveProfile` treats it as missing).

### 6.2 Suspension

`account_suspension (user_id PRIMARY KEY, reason, created_at, created_by)`.
While a row exists:

- `POST /api/online/identity` returns `403 account-suspended`: no online rooms
  or quick match.
- The account drops out of public reads: `ACTIVE_PUBLIC_USER` and the
  leaderboard filters add `NOT EXISTS (… account_suspension …)`, so the profile
  404s and the account leaves boards.
- Register, rename and report return `403 account-suspended`.
- Local, AI and lesson play keep working; the account can still delete itself.

Lifting deletes the row. Ledger and ratings are untouched.

### 6.3 Response time

Commit publicly to reviewing reports within **48 hours**. The founder is the
operator at launch; the admin page plus a daily count in `/admin/stats` is the
alert. The founder decides the final number.

### 6.4 Published contact

`hi@shaxda.app` is already on `/legal#xiriirka`. Add it to the report sheet
footer and as a `Nala soo xiriir` row on the Adiga tab (this also covers the
paperwork blocker about the Support URL).

### 6.5 Terms before UGC (Play)

One line under the username field at registration and above the guest-name
field: `Markaad sii wadato, waxaad oggolaatay shuruudaha` with a link to
`https://shaxda.app/legal#isticmaal-fiican`. It overlaps the paperwork
blocker about an in-app legal link; whoever lands first owns the link row.

## 7. Contract-change proposal: Mobile API v1

All additive. Lives in `packages/shared/src/api/moderation.ts`, registered in
`packages/shared/src/api/index.ts`, with fixtures. No change to
`packages/shared/src/index.ts`, the room protocol, or the queue protocol.

| Method | Path                          | Auth  | Request                                                                                                                                                                       | Response                      | Errors (beyond `ownerErrors`)                                                                 |
| ------ | ----------------------------- | ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- | --------------------------------------------------------------------------------------------- |
| POST   | `/api/v1/reports`             | owner | body `{ target: { kind: "account", username } \| { kind: "guest", displayName, roomCode }, context: "profile" \| "room", reason: "name" \| "behaviour" \| "other" }` (strict) | `{ received: true }`          | `404 player-not-found`, `400 cannot-report-self`, `429 report-limit`, `403 account-suspended` |
| GET    | `/api/v1/me/blocks`           | owner | `emptyRequest`                                                                                                                                                                | `{ blocked: [{ username }] }` | —                                                                                             |
| PUT    | `/api/v1/me/blocks/:username` | owner | params `playerParamsSchema`, body `{ blocked: boolean }` (strict)                                                                                                             | `{ username, blocked }`       | `404 player-not-found`, `400 cannot-block-self`, `409 block-limit`                            |

Notes:

- A guest report requires `context: "room"`; an account report accepts both.
- `PUT` with a boolean body avoids adding `DELETE` to `ApiEndpoint["method"]`.
  It is idempotent both ways. Unblocking an account that no longer resolves
  succeeds, so a blocker can clean up after a rename.
- Username lookups go through `resolveProfile`, so a current alias works and a
  retired or suspended name 404s. No request accepts a user id.
- Changed meaning, no new code: `register` and `changeUsername` return
  `reserved` for filtered names as well.
- New code outside the registry: `POST /api/online/identity` may return
  `403 account-suspended`. Clients already map unknown codes to generic copy;
  the app adds Somali copy for it.

## 8. Build slices, after sign-off

Each is one commit with tests, in this order.

1. `feat(shared): add the name filter` — function, lists, unit tests
   (Scunthorpe cases, leet, Cyrillic, both languages).
2. `feat(web): filter chosen usernames` — body schemas and web forms; route
   tests for `reserved`.
3. `feat(worker): drop filtered guest display names` — `assignGuestSlot`;
   worker test.
4. `feat(db): add reports, blocks, suspensions` — migration `0013`, queries,
   worker-pool tests.
5. `feat(shared): add moderation endpoints` — the §7 contract change (needs
   the lead's approval first).
6. `feat(web): serve report and block routes` — route tests (auth, limit,
   dedupe, self, alias).
7. `feat(web): add the reports admin page` — dismiss, force rename, suspend;
   identity and public-read effects; tests.
8. `feat(mobile): report and block players` — profile, room, result,
   leaderboard and history name hiding; guest-name check; consent line;
   contact row; jest tests.
9. `docs(legal): describe reports and blocks` — Somali copy flagged for
   review.

Out of scope here: web online-page report/block UI (web online play retires
at the launch gate and is not reviewed by either store), quick-match block
enforcement, and any free-text or chat moderation (there is none).

## 9. Decisions for the lead

1. Approve the §7 contract change.
2. Migration number `0013` for `player_report`, `player_block`,
   `account_suspension`, `moderation_action` and `username_claim.retired_at`.
3. Keep suspension in this pass, or ship report, block, filter and force
   rename first and add suspension later. (Force rename plus account deletion
   on request already lets us act on a report; suspension is the stronger
   tool if a renamed player keeps reoffending.)
4. Guests report by email, not through the API. Acceptable?
5. The 48-hour response commitment (founder).
6. Who reviews the Somali word list.
