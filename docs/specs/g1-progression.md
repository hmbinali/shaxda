# G1 — Progression: Titles, Dhibco, Levels, Boards and Stones (Spec)

| Field      | Value                                                                                                                                                                                                                                                                                                  |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Status     | `frozen@9a8e46d` (see [README](README.md#spec-index))                                                                                                                                                                                                                                                  |
| Wave       | Outside the V2 waves. Mobile-app scope (founder, 2026-12-06).                                                                                                                                                                                                                                          |
| Depends on | R1 (the public record in `player_rating`), R2 (which matches are processed), R6-core (exclusions and corrections), R3 (leaderboard reads), R4 (profile), A3 if shipped, and the mobile M0 contracts                                                                                                    |
| Register   | F9, P22–P28 (added at the freeze), F8 (overridden in part by F9), P8                                                                                                                                                                                                                                   |
| Contracts  | Consumes [§2.1](v2-contracts.md#21-h1-tables), [§2.5](v2-contracts.md#25-r1-extension), [§5](v2-contracts.md#5-access-matrix), [§7.3](v2-contracts.md#73-arithmetic-and-reads), [§7.4](v2-contracts.md#74-corrections), [§8](v2-contracts.md#8-deletion). Adds one table and additive API fields (§3). |
| Design     | [`docs/design/rebrand/`](../design/rebrand/README.md) and the canvas it was imported from                                                                                                                                                                                                              |
| Touches    | `packages/shared` (progression rules, catalog, Zod), `packages/db` (reads, one migration), `packages/i18n`, `web` (API v1), `mobile` (board skins, Darajo, Adiga, picker, share)                                                                                                                       |

G1 gives a signed-in player reasons to come back and something to show. It
adds a title, a points total called **Dhibco**, a level (**Heerka** 1–10),
and one board and one stone set that open at each level. It also adds
day, week, and month boards beside the all-time leaderboard, and two share
images. Nothing is bought, and there is no coin or shop.

Almost all of it is arithmetic over numbers R1 already publishes. G1 adds
one small table for the equipped board and stones, and no new write path
for points or levels.

## 1. Outcome and non-goals

**Outcome.** After a rated game, a player sees their Darajo change and their
Dhibco grow. Enough Dhibco raise their level and open a new board and stone
set, which they can equip and show on their profile and share images. A
player who cannot yet reach the all-time board can still top today's or this
week's.

### Must

1. **Titles.** Every rated player has one of three titles, derived at read
   time: Bilow, Tartame, Xeeldheere (P24).
2. **Dhibco.** Lifetime Dhibco come from the public record: 3 per rated win,
   2 per rated draw, 1 per rated loss (P22). Only processed rated events
   count (P8).
3. **Levels.** The level is a function of lifetime Dhibco (P23). Nothing
   stores it.
4. **Catalog.** Ten boards and ten stone sets, one of each per level (§3.2).
   Heerka 1 is **Asal**, the board live on the web today, with **Qori**
   stones, so an existing player's first game in the app looks familiar.
5. **Equip.** A signed-in player picks any unlocked board and stone set. The
   choice is stored per account and checked on the server (§3.3, §3.4).
6. **Period boards.** The Darajo tab has four filters: Maanta, Todobaad, Bil
   (ranked by Dhibco earned in the period) and Guud (R3's leaderboard,
   ranked by Darajo).
7. **Share images.** A profile card and a result card, both rendered on the
   device (§4.6).
8. **One cue language on every skin.** Blue ring for the selected stone,
   green dot for a legal move, honey line for a jare, a dot on the light
   piece and a ring on the dark piece. A skin changes materials and never
   the cues.

### Should

- A "next reward" card on the Ciyaar tab that names the next board and stone
  set and shows progress.
- An unlock moment on the result screen when a confirmed result raises the
  level, with an equip button.
- A preview of a locked board on the large board in the picker, with its
  level.

### Must not

- Take money, sell anything, or add coins, a shop, random rewards, or paid
  accounts.
- Give Dhibco for friendly, local, AI, or guest games.
- Take anything away for not playing. There are no streak penalties and no
  resets.
- Send push notifications.
- Add a dark theme. The app is light only (F9).
- Change what the game Worker reads or writes. G1 has no game Worker code.
- Store a level, a title, a rank, or a lifetime points total.

### Not in this spec

Seasons and seasonal resets; an achievements or badges list; friends,
followers, and chat; custom avatars; a per-profile link-preview image drawn
on the server (§4.6); letting an opponent see your board or stones during
play (P27).

## 2. Decisions and dependencies

### Founder decisions and defaults

These rows are in the [register](README.md#decision-register). The founder
made the F9 decisions during the design review on 2026-12-06 and accepted
the P22–P28 values the same day.

| ID  | Decision or default                                                                                                                                                                                                                                                                    | Why                                                                                                                              |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| F9  | Players earn titles, levels, boards, and stones through rated play. Nothing is bought. The app is light only. The tabs are Ciyaar, Darajo, Adiga, with game history inside Adiga. Titles are Bilow, Tartame, Xeeldheere. Heerka 1 is the board on the web today. Overrides F8 in part. | Founder, design review 2026-12-06                                                                                                |
| P22 | Dhibco per processed rated event: win 3, draw 2, loss 1. Lifetime Dhibco = `3 × rated_wins + 2 × rated_draws + rated_losses`.                                                                                                                                                          | A pure read of `player_rating`. A loss still earns one, so playing is never wasted. Rebuilds and corrections need no extra code. |
| P23 | Level thresholds in lifetime Dhibco, Heerka 1 to 10: 0, 10, 25, 45, 70, 100, 140, 190, 250, 320.                                                                                                                                                                                       | A first unlock after about four rated wins; Heerka 10 after roughly 110 wins or 160 mixed games.                                 |
| P24 | Titles: **Bilow** when the player has no `player_rating` row or the rating is provisional (effective RD > 110); **Tartame** when not provisional and rating < 1600; **Xeeldheere** when not provisional and rating ≥ 1600, at full precision.                                          | Uses R1's own provisional rule (P18), so "Bilow" and "Darajo ku meel gaar ah" always agree.                                      |
| P25 | Period boundaries use East Africa Time, a fixed UTC+3 offset. A day starts at 00:00 EAT, a week on Monday 00:00 EAT, a month on the 1st 00:00 EAT. A match belongs to the period that contains its `ended_at`.                                                                         | "Maanta" should mean today for most players. A fixed offset is as simple as UTC.                                                 |
| P26 | A period board lists active accounts with a current username and `excluded = 0` that have at least one processed rated event in the period. Order: Dhibco in the period descending, then fewer games first, then `board_key` ascending. It shows the top 100.                          | An activity board needs no RD rule. `board_key` (P20) breaks ties without a user id.                                             |
| P27 | Boards and stones are per viewer. A player sees their own equipped set in every mode on their own device. An opponent never sees it during play. The public profile and the share images show it.                                                                                      | No protocol change, no readability risk for the opponent.                                                                        |
| P28 | Share images are drawn on the device. Link previews keep R4's rule (username only, one static brand image).                                                                                                                                                                            | No image service to run or pay for.                                                                                              |

### How G1 applies existing rows

| ID     | How G1 applies it                                                                                                                                             |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F8     | Still true for persistence. Its "no tiers, no achievements" clause is overridden by F9 for titles, levels, and earned boards and stones only.                 |
| P8     | Dhibco, levels, titles, and period boards count processed rated events only. A pending, held, friendly, pair-cap-skipped, or invalidated match earns nothing. |
| P7     | The pair cap already limits two friends trading rated games to three counted games a day. G1 adds no second cap.                                              |
| P18    | "Provisional" is R1's function. G1 never tests stored RD.                                                                                                     |
| P5, §8 | No username is stored. Pending and final accounts get the neutral label and appear on no board.                                                               |
| F2     | A result share image never names the opponent (§4.6).                                                                                                         |

### Founder questions

| ID  | Question                                                                   | Recommendation                                                                    | Blocks                  |
| --- | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | ----------------------- |
| Q6  | Are the point values, level thresholds, and the 1600 line right (P22–P24)? | Accepted by the founder on 2026-12-06. Tune after data through a contract change. | Nothing                 |
| Q7  | East Africa Time for period boards (P25)?                                  | Accepted by the founder on 2026-12-06.                                            | Nothing                 |
| Q4  | Somali review of every draft in §7, including board and stone names.       | One native review.                                                                | Release, not the freeze |

## 3. Contracts

### 3.1 Pure rules

`packages/shared/src/progression.ts`, exported as `@shaxda/shared/progression`.
Pure functions with no I/O, used by the web Worker and the app:

```ts
export const PROGRESSION_V = 1;
export const POINTS = { win: 3, draw: 2, loss: 1 } as const;
export const LEVEL_THRESHOLDS = [
  0, 10, 25, 45, 70, 100, 140, 190, 250, 320,
] as const;
export const EXPERT_RATING = 1600;

export function dhibcoFromRecord(r: {
  wins: number;
  draws: number;
  losses: number;
}): number;
export function levelFromDhibco(dhibco: number): {
  level: number; // 1–10
  nextAt: number | null; // threshold of the next level; null at Heerka 10
};
export type Title = "bilow" | "tartame" | "xeeldheere";
export function titleFromRating(
  r: { rating: number; provisional: boolean } | null,
): Title;
export function periodRange(
  kind: "day" | "week" | "month",
  nowMs: number,
): { startMs: number; endMs: number }; // half-open, EAT (P25)
```

A change to `POINTS`, `LEVEL_THRESHOLDS`, or `EXPERT_RATING` bumps
`PROGRESSION_V`. Because everything is derived at read time, the change
applies to every player at once and needs no migration.

### 3.2 Catalog

`packages/shared/src/cosmetics.ts`. Ids are permanent strings; display names
live in `packages/i18n`.

| Heerka | Board id   | Board                         | Stone id   | Stones                       |
| ------ | ---------- | ----------------------------- | ---------- | ---------------------------- |
| 1      | `asal`     | The board on shaxda.app today | `qori`     | Maple and ebony wood         |
| 2      | `alwaax`   | Walnut with maple inlay       | `quruurux` | River pebbles                |
| 3      | `bacaad`   | Lines drawn in sand           | `dhoobo`   | Fired clay                   |
| 4      | `sabuurad` | Chalk on a green board        | `aleel`    | Cowrie shells                |
| 5      | `dheri`    | Terracotta with incised lines | `kuul`     | Painted beads                |
| 6      | `dermo`    | Woven straw mat               | `foox`     | Frankincense and myrrh resin |
| 7      | `badweyn`  | Deep sea                      | `quraarad` | Glass                        |
| 8      | `marmar`   | White marble with gold inlay  | `luul`     | Pearl and ink                |
| 9      | `habeen`   | Night sky                     | `xiddig`   | Moon and star                |
| 10     | `dahab`    | Black marble with brass inlay | `dahab`    | Gold and dark silver coins   |

A board and a stone set are chosen independently. All twenty ship inside the
app; nothing is downloaded. The artboards `Board-Ideas`, `Stone-Ideas`, and
`Kit-A` in the design folder give the exact colours, gradients, and shapes.

### 3.3 Table

G1b's migration adds one table. Its number is assigned at merge
([§11](v2-contracts.md#11-migration-ownership)), from the block the mobile
M0 reserves for the API lane.

```sql
CREATE TABLE player_cosmetic (
  user_id    TEXT    PRIMARY KEY,   -- private; no FK to user, like player_rating
  board_id   TEXT    NOT NULL,
  stone_id   TEXT    NOT NULL,
  updated_at INTEGER NOT NULL
);
```

No row means the Heerka 1 defaults. Every read is by primary key, so there is
no other index. A3's finalization deletes the row.

### 3.4 API

These join the Mobile JSON API v1 that the mobile M0 freezes. All fields are
additive; a client that does not know them ignores them.

| Route                                                    | Access                   | Response or effect                                                                                                                        |
| -------------------------------------------------------- | ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/v1/me/progress`                                | Owner, `no-store`        | `{ progressionV, dhibco, level, nextAt, title, equipped: { board, stones }, firstName, asOf }`                                            |
| `PUT /api/v1/me/cosmetics`                               | Owner                    | Body `{ board, stones }`, both Zod enums of §3.2. The server derives the level and refuses a locked id with `cosmeticLocked`. Idempotent. |
| Profile and rating responses (R4, `/api/players/...`)    | Public                   | Gain `title`, `dhibco`, `level`, `equipped`.                                                                                              |
| Leaderboard rows (R3)                                    | Public                   | Gain `title`.                                                                                                                             |
| `GET /api/v1/leaderboard/points?period=day\|week\|month` | Public, edge-cached (§6) | `{ period, startMs, endMs, asOf, rows: [{ rank, username, avatar, title, dhibco, games }] }`                                              |
| `GET /api/v1/leaderboard/points/me?period=...`           | Owner, `no-store`        | `{ dhibco, games }` for the period. The app finds its rank in the public rows; outside the top 100 it shows the points without a rank.    |

`firstName` is the first word of the account's provider name, returned to the
owner only, for the Adiga heading. It falls back to the username. It never
appears in a public response, a share image, or a link.

The owner always comes from the session. No route accepts a user id.

### 3.5 Period board read

One indexed ledger read per cache miss, the same shape as R3's "most active"
list ([R3 §4.6](r3-leaderboard.md#46-most-active-should)):

```sql
SELECT mp.user_id,
       SUM(CASE mp.result WHEN 'win' THEN ?3 WHEN 'draw' THEN ?4 ELSE ?5 END) AS dhibco,
       COUNT(*) AS games
  FROM match m
  JOIN match_rating mr ON mr.match_id = m.id AND mr.rating_status = 'processed'
  JOIN match_player mp ON mp.match_id = m.id
 WHERE m.rated = 1 AND m.ended_at >= ?1 AND m.ended_at < ?2
 GROUP BY mp.user_id;
```

It walks `match_rated_ended_idx`, then primary keys. The caller joins
`player_rating` (for `excluded` and `board_key`) and the account row (for the
username and the A3 state), applies P26, and keeps 100 rows. The point values
are bound from `POINTS`, never written into SQL. `EXPLAIN QUERY PLAN`
evidence is recorded before G1c merges.

## 4. Behaviour and failure handling

### 4.1 When numbers change

- Dhibco and the level change when R1 decides a match as `processed`. While
  the decision is pending the result screen shows the rating state label
  ("Waa la xisaabinayaa") and no Dhibco gain. It never shows an estimate.
- A pair-cap-skipped or invalidated match shows its existing label and no
  Dhibco.
- A correction rebuild ([§7.4](v2-contracts.md#74-corrections)) can lower a
  player's Dhibco, and so their level. Nothing is written: the next read
  simply returns the new numbers.

### 4.2 Equipping

- `PUT /api/v1/me/cosmetics` reads the caller's `player_rating` row, derives
  the level, and writes the row only when both ids are unlocked.
- If a correction leaves an equipped id above the player's level, every read
  returns the highest unlocked default instead. The stored row is left
  alone, so the choice returns if the level does.
- The app keeps the last confirmed choice on the device and uses it offline.
  Equipping needs the network; offline, the picker says so and changes
  nothing.
- A guest sees the picker with every item above Heerka 1 locked and a
  sign-in prompt.

### 4.3 Titles on player cards

The room protocol does not carry ratings. A client that wants to show an
opponent's title and Darajo looks them up by username through the public
rating route and caches the answer for the game. If the lookup fails, the
card shows the username alone.

### 4.4 Period boards

- The first request after a period starts returns an empty list with a
  truthful empty state, never an error.
- A D1 error is a 5xx with no public cache header, never an empty board
  (the same rule as R3).
- During a correction rebuild the board shows R3's "ratings updating" note.

### 4.5 Kill switch

A web variable `PROGRESSION_ENABLED`. When off, the API returns the Heerka 1
defaults and no titles, Dhibco, or period rows, and `PUT` answers
`progressionDisabled`. The app then hides the Dhibco chip, the level card,
the picker entry, and the three period filters. Play, ratings, and the
all-time board are unaffected.

### 4.6 Share images

- **Profile card** (`Share-Me`, 1080 × 1350): logo, username, title, Darajo,
  all-time rank, rated wins, the equipped board, and `shaxda.app/u/<username>`.
- **Result card** (`Share-Result`, 1080 × 1350): the final position on the
  sharer's equipped board, "Guul!" or the draw or loss wording, the sharer's
  username, and the same link. It never shows the opponent's name, and it is
  offered for friendly games too, because it reveals nothing about them (F2).
- Both are drawn on the device from data already on screen and handed to the
  system share sheet. There is no upload and no server render.
- Link previews keep one static brand image and the username in the title
  (R4). A per-profile preview image (`Link-Me`) is later scope and needs
  evidence that links are shared enough to justify an image service.

## 5. Privacy and access

- Public for an active account with a username: title, Dhibco, level, and the
  equipped ids. They reveal nothing that the public record does not.
- Private: `firstName`, and the user id everywhere.
- Pending and final accounts (A3) are on no board and their profile is a 404,
  as for every other public read.
- An excluded account (R6) keeps its own numbers and picker and appears on no
  board.

## 6. Resource budget

| Read              | Trigger                     | Cache              | Rows read                                              |
| ----------------- | --------------------------- | ------------------ | ------------------------------------------------------ |
| `me/progress`     | Signed-in app start, result | none               | 2 (`player_rating`, `player_cosmetic`)                 |
| Equip             | A tap in the picker         | none               | 2, plus 1 write                                        |
| Day board         | Cache miss                  | 55 s public edge   | ≈ 4 per processed rated match that day, plus 2 per row |
| Week board        | Cache miss                  | 5 min public edge  | ≈ 4 per match that week, plus 2 per row                |
| Month board       | Cache miss                  | 15 min public edge | ≈ 4 per match that month, plus 2 per row               |
| Own period points | Opening a period filter     | none               | ≈ 3 per own rated match in the period (owner index)    |

Budget: an uncached board read stays under 20,000 rows and 150 ms in D1. If
preview or production breaks that, G1c moves that period to a snapshot
rebuilt by the existing cron dispatcher, the same fallback R3 keeps in
reserve ([R3 §4.5](r3-leaderboard.md#45-snapshot-fallback-only-on-measured-failure)).
No snapshot table exists before that is measured.

## 7. Somali copy

New keys sit behind `TODO(translation-review)` until the Q4 review. `shaxda`
and `jare` stay unchanged. "Todobaad" is the founder's spelling.

| Key                                                | Draft                                                                        |
| -------------------------------------------------- | ---------------------------------------------------------------------------- |
| `tabs.play` / `rank` / `me`                        | Ciyaar / Darajo / Adiga                                                      |
| `title.bilow` / `tartame` / `xeeldheere`           | Bilow / Tartame / Xeeldheere                                                 |
| `points.label` / `count`                           | Dhibco / {n} dhibco                                                          |
| `level.label` / `progress` / `remaining`           | Heerka {n} / {n} / {m} dhibco / {n} dhibco ayaa u dhiman                     |
| `level.next`                                       | Heerka {n}: {board} iyo {stones}                                             |
| `points.ratedOnly`                                 | Dhibco waxaa laga helaa ciyaaraha Tartanka oo keliya.                        |
| `board.filter.day` / `week` / `month` / `all`      | Maanta / Todobaad / Bil / Guud                                               |
| `board.heading.day` / `week` / `month`             | Dhibcaha maanta / Dhibcaha todobaadkan / Dhibcaha bishan                     |
| `board.yourPlace` / `allTimeRank` / `empty`        | Kaalintaada / Kaalin guud / Weli cidna dhibco ma helin.                      |
| `picker.title` / `boards` / `stones`               | Loox iyo dhagax / Looxyada / Dhagxaanta                                      |
| `picker.current` / `open` / `chosen` / `openCount` | Hadda / Furan / La doortay / {n} / 10 furan                                  |
| `picker.offline` / `signIn`                        | Khadka ayaad ka maqan tahay. / Gal koontada si aad u furto.                  |
| `boards.*`                                         | Asal, Alwaax, Bacaad, Sabuurad, Dheri, Dermo, Badweyn, Marmar, Habeen, Dahab |
| `stones.*`                                         | Qori, Quruurux, Dhoobo, Aleel, Kuul, Foox, Quraarad, Luul, Xiddig, Dahab     |
| `share.invite` / `win` / `player`                  | Ila ciyaar / Guul! / Ciyaaryahan Shaxda                                      |
| `result.opponentLeft`                              | {name} waxaa u haray {n} dhagax                                              |
| `menu.title` / `sound` / `vibration`               | Ciyaarta / Cod / Gariir                                                      |

## 8. Milestones

G1 ships in four milestones, in this order. Each can be activated on its
own. Every slice is one commit with its tests and passes `pnpm lint`,
`typecheck`, `test`, and `build`, plus `pnpm test:worker` when it touches
`packages/db` or `web`.

| Milestone | Gives the player                       | Needs                  | Mobile lanes           | Design artboards                                    |
| --------- | -------------------------------------- | ---------------------- | ---------------------- | --------------------------------------------------- |
| G1a       | Title, Dhibco, and level everywhere    | R1, R4                 | L5 (API), L6 (screens) | `Play`, `Me`, `Result`, `Ranking`                   |
| G1b       | Ten boards, ten stone sets, the picker | G1a                    | L1 (skins), L5, L6     | `Collection`, `Board-Ideas`, `Stone-Ideas`, `Kit-A` |
| G1c       | Maanta, Todobaad, and Bil boards       | G1a, R3                | L5, L6                 | `Ranking`                                           |
| G1d       | Profile and result share images        | G1a; G1b for the board | L6, L3 (share sheet)   | `Share-Me`, `Share-Result`                          |

### G1a — Titles, Dhibco, levels

1. `feat(shared): add the progression rules` (§3.1, with boundary tests)
2. `feat(shared): add progression fields to the API v1 schemas and fixtures`
3. `feat(web): return title, Dhibco, and level with the public record`
4. `feat(web): add the owner progress route`
5. `feat(i18n): add Somali progression copy`
6. `feat(mobile): show title, Dhibco, and level on Ciyaar, Adiga, and the result`

Done when a rated win raises Dhibco by 3 on the result screen after the
decision is confirmed, a friendly game changes nothing, and the three titles
appear at their boundaries.

### G1b — Boards and stones

1. `feat(shared): add the board and stone catalog`
2. `feat(db): add player_cosmetic`
3. `feat(web): add the equip route with the level check`
4. `feat(db): delete the cosmetic row when an account is finalized`
5. `feat(mobile): add the skin interface and the Asal and Alwaax boards`
6. `feat(mobile): add the remaining eight boards`
7. `feat(mobile): add the ten stone sets`
8. `feat(mobile): add the board and stone picker`

Done when every board passes the cue check in §9, a locked id is refused by
the server, and a guest plays on Asal with Qori.

### G1c — Period boards

1. `feat(shared): add the period range rule` (EAT boundaries, with tests)
2. `feat(db): read Dhibco earned in a period` (with the query plan recorded)
3. `feat(web): add the period board routes and their caching`
4. `feat(mobile): add the Maanta, Todobaad, and Bil filters to Darajo`

Done when a game that ends at 23:59 EAT counts for that day and one at 00:00
EAT for the next, and an excluded account appears on no board.

### G1d — Share images

1. `feat(mobile): render the profile share image`
2. `feat(mobile): render the result share image`
3. `feat(mobile): open the share sheet from Adiga and the result`

Done when both images match the artboards at 1080 × 1350 on iOS and Android,
and the result image never contains the opponent's name.

### Who builds each slice

The founder set this on 2026-12-06: Codex builds G1 wherever it can. Claude
Opus takes only the slices Codex cannot do properly.

| Slices                     | Builder     | Why                                                                                                           |
| -------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------- |
| G1a.1–5, G1b.1–4, G1c.1–3  | Codex       | Rules, schemas, one migration, routes, and copy. Each has exact tests in §9.                                  |
| G1a.6, G1b.8, G1c.4, G1d.3 | Codex       | Screens built from fixtures and a finished artboard.                                                          |
| G1b.5                      | Opus        | The skin interface and the first two boards set the pattern for the rest. Asal must match the live web board. |
| G1b.6–7, G1d.1–2           | Codex first | Drawing work judged by eye against the artboards. Opus takes a slice over under the rule below.               |

Opus takes a slice over when Codex's result fails that slice's done-when
check twice, or when a screenshot review against the artboard still shows a
clear difference after one round of fixes. The hand-over names the failing
check. Opus also reviews every Codex slice that draws a board, a stone set,
or a share image before it is merged.

Give Codex one slice at a time, with this spec, the artboards named in the
table above, and the slice's tests. Do not hand it a whole milestone.

## 9. Acceptance tests

- **Unit.** Dhibco for 0/0/0 and mixed records; every level threshold, one
  below and exactly on; Heerka 10 has `nextAt = null`; titles at RD 110 and
  110.01 and at 1599.99 and 1600; period ranges across a day, a Monday, a
  month end, and a leap day, in EAT.
- **Workers and D1.** The owner route returns the defaults for an account
  with no rating row. Equip accepts an unlocked pair, refuses a locked board
  and a locked stone set, ignores a user id in the body, and needs a session.
  A period board excludes friendly, pending, held, pair-cap-skipped, and
  invalidated matches, excluded accounts, and pending or final accounts.
  After a correction rebuild that removes a win, Dhibco drop by 3 with no
  other write.
- **Sample matches.** Against the M1–M10 walkthrough: M1 (friendly) gives
  nothing; M2 (rated, resignation) gives the winner 3 and the loser 1; M4
  (pair cap) gives nothing; M10 (deleted account) appears on no board.
- **Board cue check.** For each of the ten boards, a screenshot with a
  selected stone, two legal moves, and a jare. The selected ring, the legal
  dots, and the jare line must each be visible, and the dot and ring marks
  must be visible on all ten stone sets. Run on the iOS Simulator and once
  on the Android emulator.
- **Mobile flows (Maestro).** Finish a rated game and see Dhibco rise; open
  the picker, equip Alwaax, and see it in the next game; switch the four
  Darajo filters; share from Adiga.

## 10. Rollout and rollback

- Order: migration → web (with `PROGRESSION_ENABLED` off) → app → switch on.
- Rollback: switch off. The table can stay; no stored number depends on it.
- A change to the point values or thresholds is a `PROGRESSION_V` bump and a
  web and app release. It needs no migration and no rebuild.

## 11. Notes for the agent who builds this

Read in this order: this spec, `docs/design/rebrand/README.md`, contracts
[§7.3](v2-contracts.md#73-arithmetic-and-reads) for the provisional rule, R3
for the leaderboard reads, then the mobile lane brief you are working in.

- **Nothing starts until the milestone you are building is activated.** G1
  is frozen, and a frozen spec does not activate anything. The activation
  commit adds the G1 paragraph to `AGENTS.md`.
- **Keep the first run familiar.** Heerka 1 is the board people already play
  on. Rebuild it from `Board-Web` so it matches the live board: the same
  proportions, colours, and piece sizes, drawn as clean vectors. Do not
  restyle it.
- **Make it smooth.** Draw every board and stone set as vectors on the Skia
  canvas, behind one skin interface, so the engine and the gestures never
  know which skin is active. Meet the frame budgets the board lane already
  owns. Switching skins is a short cross-fade, and with reduced motion it is
  an instant swap. Do not ship noisy textures that shimmer when the board
  moves.
- **Build against fixtures first.** Slice G1a.2 adds API fixtures so the app
  screens can be built before the routes exist.
- **Derive, never store.** If you find yourself adding a column for a level,
  a title, a rank, or a points total, stop: it is a read of `player_rating`.
- **Use the i18n keys.** No Somali string is written inside a component.
- **Light only.** Do not add dark variants of these screens.
- **Sample numbers in the designs are made up.** Where a design number
  disagrees with P22–P23, the rules win.

## 12. Changes made at the freeze

| File                                  | Change                                                                                              |
| ------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `docs/specs/README.md`                | Add F9 and P22–P28; set G1 to `frozen@<commit>`; add the new terms to the glossary; log the change. |
| `docs/specs/r3-leaderboard.md`        | "Not in R3": tiers and period boards are G1's. Rows gain `title` (additive).                        |
| `docs/specs/r4-profile-statistics.md` | The profile gains title, Dhibco, level, and the equipped set (additive). Share images are G1d's.    |
| `docs/specs/a3-account-deletion.md`   | Finalization deletes the `player_cosmetic` row.                                                     |
| `docs/specs/v2-contracts.md`          | Add `player_cosmetic` to §2, the new fields to §5, and `PROGRESSION_ENABLED` to §10.3.              |
| `AGENTS.md`                           | Not changed at the freeze. The first commit of the milestone activated adds the G1 paragraph.       |
