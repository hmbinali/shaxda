# Shaxda V2 Specs — Index and Decision Register

This folder holds one implementation spec per V2 milestone, the shared
contracts every spec links to, and this index. Read in this order:

1. [`docs/shaxda-v2.md`](../shaxda-v2.md) — V2 scope, goals, and waves.
2. [`v2-contracts.md`](v2-contracts.md) — the canonical schema, lifecycle,
   policy, access matrix, protocol, jobs, and proof evidence. Specs link to
   it and never restate competing SQL, enums, or message shapes.
3. The milestone spec you are implementing.

`docs/shaxda_game.md` still wins for game rules. Document precedence is set
in `docs/shaxda_prd.md` §27.

## Status vocabulary

| Status            | Meaning                                                                                                  |
| ----------------- | -------------------------------------------------------------------------------------------------------- |
| `draft`           | Written, not yet aligned with the contracts.                                                             |
| `revised`         | Aligned with `v2-contracts.md` and this register; may still change before the freeze.                    |
| `frozen@<commit>` | Promises fixed at that commit. Changes only through an explicit contract-change commit (below).          |
| `deferred`        | Frozen scope is not scheduled; the reason is stated in the index.                                        |
| `shipped@<date>`  | Implemented, merged, and verified in production for its milestone gate. Set only by the shipping commit. |

A spec being `frozen` does **not** activate its milestone. Implementation
starts only when the spec is frozen **and** its milestone is activated
(`AGENTS.md`).

## Current implementation planning

As of 2026-11-14, all 17 milestone specs are frozen. H1 Match Persistence,
H2 Match History and Detail, and X1a Product Analytics are activated for local
implementation and verification.
R1 Rating System, R2 Rated Play Rules, and R6-core Ranking Integrity are
activated together for local implementation from Wave 1 commit `5b94a5c`
after E5. Public rated play stays disabled pending the wave 2 release gates.
X1b Online Counters is activated for local implementation from the verified
Wave 2 integration commit `103f391`, with H1, X1a, and R2 integrated.
A3 Account Deletion is approved for V2 before public rated play (Q1,
2026-11-14) and activated for local implementation after the sign-in token
retention fix.
AI1 AI Opponent is frozen at `cca47f2` and activated for local implementation
(founder, 2026-12-06). It sits outside the V2 waves and touches only
`packages/ai`.
G1 Progression (titles, Dhibco, levels, boards and stones) is frozen at
`9a8e46d` (founder, 2026-12-06) for the mobile app. G1a is activated for
local implementation; `AGENTS.md` says which of its slices may start before
R4 and mobile M0. G1b, G1c, and G1d are not activated. Codex builds G1 where it can; G1's §8 names the slices
Claude Opus takes.
Sponsorship (S1–S3) and publishing work are scheduled later.

The [build guide](../build_guide.md) maps the specs to session assignments,
merge order, and shared-file ownership. E5 passed its reporting gate and E6
passed for H2. The R3 snapshot remains a draft under the contract-change
process below.

## Wave 2 verification

The combined implementation merged into `main` in
[PR #49](https://github.com/hmbinali/shaxda/pull/49). On 2026-11-14, the combined
local build passed `pnpm check`, the Better Auth schema check, and all 86
Playwright cases in one run with fresh local D1.
The follow-up [CI run](https://github.com/hmbinali/shaxda/actions/runs/43594914621)
passed the full check, browser, and performance suites after the Google
token-expiry fix.

Both preview Workers share `shaxda-db-preview`, with migrations `0000`–`0005`
applied. The public smoke checks passed and both Worker source paths returned 404. The nightly analytics job kept the synthetic 90-day row and removed the
91-day row. A signed-in user outside the stats allowlist received 403.

| Work                    | Local implementation and verification                                                                                                                                                                                                       | Preview on 2026-11-14                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Production                                                         |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| H1, H2, R1, R2, R6-core | The browser suite exercises saves, history, rated consent and privacy, and the Workers tests exercise the integrity rules.                                                                                                                  | The live matrix below passed M1, M2, M4, M7, M9, the declined invite, both switch rehearsals, and the authenticated pre-R2 client check. The rating rebuild found zero drift.                                                                                                                                                                                                                                                                                                                               | Release verification open.                                         |
| X1b online counters     | `9d475c5`. Verified guest and account counters, rematches, counter-write failures, the kill switch, and admin totals.                                                                                                                       | One guest room and a played rematch gave one create, one join, two starts, two completions and zero saves. The rated account invite gave one of each counter and one save.                                                                                                                                                                                                                                                                                                                                  | Seven completed UTC days of counter-to-ledger reconciliation open. |
| A3 account deletion     | `c8b3925` and `31ce14f`. Verified request, cancellation, Google authorization redirect, grace-period play, neutral match identity, finalization, username release, and local restore replay. `afd00e0` also gates the public rating lookup. | Google reauthentication, request, and cancellation passed. Request revoked all sessions, hid the public profile and rating API, and neutralized the seat on a rated match. Returning Google sign-in and cancellation restored access. Live cron finalized a backdated synthetic account and released its username. On a separate synthetic D1 database, Time Travel and idempotent replay restored pending and final states, revoked a resurrected session, and neutralized the final account on the match. | Required before public rated play.                                 |
| Google token retention  | `82dddae` and `a485e99`. Both account write hooks clear token values and expiry timestamps. Returning sign-in skips provider-token updates.                                                                                                 | Google callback succeeded. A new account confirmed no token values were stored and surfaced a retained expiry timestamp, which led to `a485e99` and a preview web redeploy. Cleared the two stale expiry timestamps. Returning Google sign-in left all token and expiry fields empty. A post-fix new-account check remains open.                                                                                                                                                                            | Returning sign-in and existing-row cleanup open.                   |

The preview online analytics switch suppressed every counter for a completed
guest game. With the web analytics switch off, both beacon endpoints returned
204, local play accepted a move, and the cron retained the 90-day fixture and
pruned the 91-day fixture. The admin page rendered for an allowlisted test
account and returned 403 after the test allowlist was removed. The M1 account
game below saved with game analytics disabled and no counter changes. A Workers
regression test covers the same save with counters off. See the
[analytics evidence and production reconciliation](../ops/x1a-analytics-runbook.md#preview-evidence-for-2026-11-14).

The preview correction rehearsal invalidated and then rescinded the rated
test result at ledger sequence 1. Each operation changed and marked one
match, and the final rebuild showed zero drift. The D1 audit records the
restore bookmarks for both operations.

The focused follow-up passed six local Playwright scenarios, 34 Worker
consent tests, and three D1 rating policy and processor tests. A repeat
preview rebuild found one processed result, no held or pending results,
and zero drift. The live browser rerun was blocked by the saved preview
site permission, and only one Chrome profile was reachable.

The next verification on `62c4f6a` reached both preview Workers and signed in
with the first approved test account. The invite form preselected Saaxiibtinimo.
A signed-out browser opened the existing rated result at ledger sequence 1
and saw its correction label. That result recorded one placement and a
resignation. A read-only rebuild again found one processed result, no pending
or held results, and zero drift. Preview game Worker version `165224a8` served
100% of traffic with `RATED_PLAY_ENABLED` and `ANALYTICS_ENABLED` both `"true"`.
The checked-in preview and production configs set the rated flag to `"false"`.
On the same commit, six focused local Playwright cases, 34 Worker cases,
and three D1 policy and processor cases passed, along with the hibernation
and E2E isolation checks.

### Live rated checks

The resumed rehearsal used two distinct approved test accounts in Chrome and
the built-in browser. All match identifiers below refer to preview only.

| Case                                             | Observed in preview                                                                                                                                                                                                                                                                                                                                                                                        |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| M1 friendly save and privacy, analytics off      | Ledger seq 2 saved a 68-action board win. Both clients acknowledged the save and both histories showed Saaxiibtinimo. Signed-out HTML and SvelteKit data matched an unknown match and returned `no-store`. The HTML returned 404 and the data carried a 404 loader error. All eight online counter rows kept the same values and update times.                                                             |
| Declined invitation                              | Seat B declined the rated invitation. Both clients saved seq 7 as friendly and the signed-out result and rating API returned 404.                                                                                                                                                                                                                                                                          |
| M2 three placements and resignation              | The consent warning let the starter wait without placing a piece. Both accounts then accepted, seats A/B/A placed three pieces, and B resigned. Seq 3 stored consent version 1 and four actions, with A winning. Both histories showed Tartan and the signed-out result and processed rating API returned 200.                                                                                             |
| M9 mixed-vote rematch                            | A voted rated and B voted friendly. B started the rematch, reversing the original starting seat. Both clients saved seq 4 as friendly and both histories showed Saaxiibtinimo. The signed-out result and rating API returned 404.                                                                                                                                                                          |
| M4 fourth rated game by the pair within 24 hours | Seq 6 was a 68-action board win and remained public. Both result overlays, both histories and public detail showed `Darajo laguma xisaabin`. The rating API returned `skipped:pairCap` without rating deltas.                                                                                                                                                                                              |
| M7 ending before the first move                  | Both accounts agreed in a rated invite room and the creator resigned before either player moved. Both clients showed the pre-move cancellation notice and no saved link. D1 stayed at seven saves. Account create/join counters rose by one each and start/completion counters did not change.                                                                                                             |
| Rated switch off and on                          | Under temporary preview version `f6ae17a2`, a pre-existing agreement survived reconnect and saved rated at seq 8. New rated votes showed the pause notice while the finished result stayed rated. A new invite rejected consent and saved friendly at seq 9. The exact original game version `165224a8` returned to 100%, both original flags were on, and a fresh two-vote rematch saved rated at seq 10. |
| Older client build                               | On the signed-in preview origin, a browser running the pre-R2 Wave 1 client `5b94a5c` cast its plain rematch vote. The other account voted rated. B started and both clients saw two placements and B's resignation. Both histories showed Saaxiibtinimo. Seq 11 stored two participants, `rated = 0`, no consent version, and `skipped:friendly`. Signed-out match HTML and the rating API returned 404.  |

Rebuilding the preview ratings after seq 10 found three processed matches,
four friendly skips, three pair-cap skips, no pending or held decisions, and
zero drift.

The older-client test used temporary preview web version `2121366c`, which
served the Wave 1 client through an opt-in `/online` URL and kept H3 replay
and the current identity endpoint available. It exercised the old client code
without reproducing service-worker cache installation. The deployment returned
to the exact H3 version `9366b599` at 100%, and the opt-in URL reverted to the
current client. H3's original rollback `d3bbbae9` remained available. No secret
values were accessed or changed. The rebuild at seq 11 found three processed
matches, five friendly skips, three pair-cap skips, no pending or held decisions,
and zero drift.

The [account verification record](../ops/v11a-a2-release-verification.md#2026-11-14--wave-2-account-privacy-follow-up)
covers the returning Google sign-in and token retention check. First-time
Google sign-in after the expiry fix remains open.

Native Somali copy review remains open under Q4. See the
[analytics runbook](../ops/x1a-analytics-runbook.md), the
[accounts runbook](../ops/v11a-accounts-runbook.md), and
[issue #48](https://github.com/hmbinali/shaxda/issues/48).

## Spec index

Register IDs are defined in the tables below. "Wave" is the build wave in
[`docs/shaxda-v2.md` §14](../shaxda-v2.md#14-build-waves).

| ID  | Spec                                                                           | Status           | Wave  | Depends on                                                            | Register IDs                       |
| --- | ------------------------------------------------------------------------------ | ---------------- | ----- | --------------------------------------------------------------------- | ---------------------------------- |
| H1  | [Match persistence](h1-match-persistence.md)                                   | `frozen@5c6d76a` | 1     | V1.1-A2                                                               | F1 F4 F8 P1 P2 P3 P4 P5 P6 P17 P21 |
| H2  | [History and match detail](h2-history-match-detail.md)                         | `frozen@5c6d76a` | 1     | H1                                                                    | F2 F8 P2 P5 P8                     |
| X1  | [Product analytics](x1-product-analytics.md) (X1a wave 1, X1b wave 2)          | `frozen@5c6d76a` | 1, 2  | X1a: none (its ledger step needs H1's migration). X1b: H1             | P12 P13                            |
| R2  | [Rated play rules](r2-ranked-play-rules.md)                                    | `frozen@5c6d76a` | 2     | H1, R1 (activated together)                                           | F1 F2 F4 P1 P2 P3 P7 P10           |
| R1  | [Rating system](r1-rating-system.md)                                           | `frozen@5c6d76a` | 2     | H1, X1a, R2 (activated together), R6-core's migration                 | F4 P4 P9 P18 P20                   |
| R6  | [Ranking integrity](r6-ranking-integrity.md) (R6-core wave 2, R6-detect later) | `frozen@5c6d76a` | 2, L  | R1, R2 (R6-core's migration lands inside R1's slices); R6-detect: X1a | P4 P7 P8 P10                       |
| A3  | [Account deletion](a3-account-deletion.md)                                     | `frozen@5c6d76a` | 2     | H1, X1a; R1 if shipped; Q1                                            | F5 P5 P11 Q1                       |
| K1  | [Quick-match queue](k1-quick-match-queue.md)                                   | `frozen@5c6d76a` | 3     | H1, R1, R2, X1b                                                       | F1 F6 P1 P3 P13 P15                |
| H3  | [Replay viewer](h3-replay-viewer.md)                                           | `frozen@5c6d76a` | 4     | H1, H2                                                                | F2 P2                              |
| H4  | [Match statistics](h4-match-stats.md)                                          | `frozen@5c6d76a` | 4     | H1, H2; X1a for the nightly backfill                                  | F7 P21                             |
| R3  | [Leaderboard](r3-leaderboard.md)                                               | `frozen@5c6d76a` | 4     | R1, R2, R6-core; A3 if shipped                                        | P8 P18 P19 P20                     |
| R4  | [Profile statistics](r4-profile-statistics.md)                                 | `frozen@5c6d76a` | 4     | H2, H4, R1, R3; A3 if shipped                                         | P8 P9                              |
| R5  | [Head-to-head and rating history](r5-head-to-head-rating-history.md)           | `frozen@5c6d76a` | 4     | R4 (with H2, R1, R3); A3 if shipped                                   | P8                                 |
| S1  | [Sponsor placements](s1-sponsor-placements.md)                                 | `frozen@5c6d76a` | Pilot | X1 (≥ 30 days of data), BRD, S2-min                                   | F3 P14 Q2 Q5                       |
| S2  | [Sponsor measurement](s2-sponsor-measurement-reports.md) (S2-min with S1)      | `frozen@5c6d76a` | Pilot | S1, X1                                                                | F3 P12 P14                         |
| S3  | [Sponsor page](s3-sponsor-page.md) (S3a pilot page, S3b rate card)             | `frozen@5c6d76a` | Pilot | S1, S2-min; S3b after a delivered report                              | F3 P14 Q3 Q5                       |
| K2  | [Queue quality](k2-queue-quality.md)                                           | `frozen@5c6d76a` | L     | K1                                                                    | P13 P15 P16                        |
| AI1 | [AI opponent](ai-opponent.md)                                                  | `frozen@cca47f2` | —     | None (`packages/game-engine` only)                                    | F8                                 |
| G1  | [Progression](g1-progression.md) (G1a–G1d)                                     | `frozen@9a8e46d` | —     | R1, R2, R6-core, R3, R4; A3 if shipped; mobile M0                     | F8 F9 P8 P22–P28                   |

Wave `L` is "later in V2": it ships only with evidence that it is needed.
AI1 sits outside the V2 waves: the founder added it on 2026-12-06 as
on-device scope for the mobile app, and it uses none of the V2 contracts.
G1 also sits outside the V2 waves. The founder asked for it on 2026-12-06
for the mobile app. It reads R1's public record and adds one small table.

The contracts and all 17 specs froze together at `5c6d76a` (revision step
12). No spec is deferred; wave-`L` parts (R6-detect, K2, S2 token links, the
S3 PDF) are frozen scope that ships only with evidence.

## Decision register

Specs cite these IDs instead of carrying their own decision tables. An
override changes one row here, and every affected spec is edited in the same
commit.

### Founder-confirmed — do not reopen

| ID  | Decision                                                                                                                                                                                                                                                                                                                 | Source                            |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------- |
| F1  | Invite games are friendly by default. Rated play needs both players' acceptance. Quick match is always rated.                                                                                                                                                                                                            | Founder, previous review          |
| F2  | Rated results and replays are public. Friendly matches are private to their two players. Visibility is explained before play.                                                                                                                                                                                            | Founder, previous review          |
| F3  | Retention first; sponsorship runs as a measured pilot.                                                                                                                                                                                                                                                                   | Founder, previous review          |
| F4  | Once both players accepted and play began, resignation or a valid disconnect/idle claim is a loss in every phase, including placement. A pre-play no-show is unrated.                                                                                                                                                    | Founder, previous review          |
| F5  | A3 deletion: seven-day cancelable grace; all of the account's usernames claimable 30 days after finalization.                                                                                                                                                                                                            | Founder, 2026-09-25               |
| F6  | Quick match may pair new/provisional accounts broadly after a short wait.                                                                                                                                                                                                                                                | Founder, K1-D1                    |
| F7  | H4 match panel shows captures, jare, repeated jare, movement turns, and a comeback badge; comeback = winner trailed by at least two captures after movement began.                                                                                                                                                       | Founder, H4-D1/D2                 |
| F8  | Only account-vs-account games are persisted; guest and AI games write nothing. No seasons, tiers, achievements, chat, spectating, tournaments, async play, or English in V2.                                                                                                                                             | V2 brief D4, D12, §5              |
| F9  | Players earn titles, levels, boards, and stones through rated play. Nothing is bought. The app is light only. Tabs: Ciyaar, Darajo, Adiga, with game history inside Adiga. Titles: Bilow, Tartame, Xeeldheere. Heerka 1 is the board on the web today. Overrides F8's "no tiers, no achievements" clause for these only. | Founder, design review 2026-12-06 |

The founder overrode F8 in part on 2026-12-06: an on-device AI opponent is
allowed ([AI1](ai-opponent.md)). Its games are never rated and never written
to the ledger, so the persistence rule stands.

The founder overrode F8 in part again on 2026-12-06: player titles, levels,
and earned boards and stones are allowed ([G1](g1-progression.md)). This is
F9. Nothing is bought. Seasons and an achievements list stay out.

### Defaults — apply until the founder overrides them

"Why" is the reason the default was chosen; "Blocks" names what cannot
freeze or ship without the row.

| ID  | Default                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Why                                                                                                                                           | Blocks                |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| P1  | **Play begins at the first accepted non-terminal action** (`place`, `removeInitial`, `move`, `capture`). Any ending before it (resign, claim, cleanup) writes no row. Every persisted match is therefore a played result.                                                                                                                                                                                                                                                          | Applies F4 with one rule; removes R2's `competition_status`/`aborted` class and H1's special cases.                                           | Freeze (H1, R2)       |
| P2  | **Visibility is derived from the agreed `rated` flag**: rated → public, friendly → participants only. No separate visibility column. A cap-skipped or invalidated rated match stays public, labelled "rating not counted" (pair cap) or "rating removed" (invalidation).                                                                                                                                                                                                           | Applies F2 with no second source of truth; visibility can never disagree with consent.                                                        | Freeze                |
| P3  | **Consent handshake**: the creator may request rated at creation; the joiner accepts or declines before the first action (decline → friendly). A rematch inherits the request, and each player's rematch vote on a clearly labelled rated rematch is that player's re-consent. Entering the quick-match queue is consent. Old cached clients cannot send consent, so their games stay friendly. Consequently a rematch is rated only when both rematch votes are rated votes (M9). | Applies F1 without a new negotiation screen; safe for cached PWA clients.                                                                     | Freeze (H1, R2, K1)   |
| P4  | **Ratings are processed in ledger ingestion order** (`match.seq`, assigned by D1 at insert), not `ended_at`. Inactivity uses `ended_at` gaps clamped at zero.                                                                                                                                                                                                                                                                                                                      | A late save lands at the tail by construction, so R1's late-event pause/rebuild path and generation machinery for normal operation disappear. | Freeze (R1)           |
| P5  | **No username snapshots in the ledger.** Readers resolve the current username/avatar from the account row; pending/deleted accounts render one neutral Somali label.                                                                                                                                                                                                                                                                                                               | Rename and deletion need no scrub, no trigger, and no late-write guard.                                                                       | Freeze (H1, H2, A3)   |
| P6  | Inbound `gameAction`, `claimWin`, and `rematch` frames carry an optional `matchNumber`; a mismatch is rejected with a typed error.                                                                                                                                                                                                                                                                                                                                                 | Cheap guard against a stale command hitting a rematch, instead of revision/request-id machinery.                                              | Freeze (protocol)     |
| P7  | Pair cap: a rated game counts only if fewer than **3** earlier-`seq` processed rated games of the same unordered pair ended in the 24 h before it (by `ended_at`, contracts §4.2). No per-account daily cap at launch.                                                                                                                                                                                                                                                             | V2 brief default; the daily cap solves no observed problem yet.                                                                               | R2 activation         |
| P8  | **One public number population**: public W/L/D, streaks, form, rating, rank, Shaxda aggregates, and charts use processed rated events only. Public match lists also show cap-skipped/invalidated rated matches, labelled, excluded from numbers. `/history` (owner) shows all saved games, labelled. The head-to-head card (participant only) counts all saved games between the two.                                                                                              | Resolves R3-D1, R4-D1, R5-D1 together; one honest rule instead of three labelled populations.                                                 | R3 implementation     |
| P9  | Fastest win = shortest normal board win (`opponentBelowThree`/`opponentCapturedAll`). Best streak = longest win run. Peak = highest post-match rating (no 1500 floor; unrated has no peak).                                                                                                                                                                                                                                                                                        | R4-D2/D3 defaults; removes R1's artificial floor.                                                                                             | R4 implementation     |
| P10 | **No cross-room "one active rated match per account" registry** in V2. Pair caps, Glicko dampening, and R6 flags cover the abuse; the queue already allows one entry per account.                                                                                                                                                                                                                                                                                                  | A per-user registry across rooms is a new distributed-state problem with little benefit at this scale.                                        | Freeze                |
| P11 | **A3 cutover is time-based**: at request the web Worker stops minting identity tickets for the account; an already-open game may finish. No web→game control path. Rooms expire after 60 idle minutes, far inside the 7-day grace.                                                                                                                                                                                                                                                 | No new control channel, active-seat index, or DO revocation protocol.                                                                         | A3 (needs Q1)         |
| P12 | Pseudonymous analytics rows kept **90 days**; daily aggregates kept indefinitely.                                                                                                                                                                                                                                                                                                                                                                                                  | Year comparisons use aggregates; detailed identifiers are not needed longer.                                                                  | X1                    |
| P13 | The game Worker may **increment** a fixed allowlist of online counters (`online_*`, `queue_*`) in `event_daily`, after H1 gives it D1. It still never reads anything but its own ledger insert result and never touches auth tables.                                                                                                                                                                                                                                               | Exact server-side online funnel with ~4 writes per game, instead of client "reporter" rules or a batch pipeline.                              | X1b (brief §6.1 edit) |
| P14 | Sponsor pilot inventory: `lobby` and `result` (local result included when the device is online). Periods 7, 14, **30 days** (not calendar month). An empty slot renders nothing. Public sponsor response edge-cached ≤ **60 s**, so takedown needs no cache purge.                                                                                                                                                                                                                 | Smaller delivery/report surface; one period unit across S1–S3 and the BRD.                                                                    | S1 (needs Q2)         |
| P15 | One pairing policy (K1 = K2): max rating gap 100/200/300/400/unbounded at 0/30/60/90/120 s of wait; **both** players' windows must admit the pair. No-show grace 45 s.                                                                                                                                                                                                                                                                                                             | Replaces K1's 100/300/any and K2's "larger window wins"; a new arrival is never forced into a surprise mismatch.                              | K1 freeze             |
| P16 | K2 cooldown after verified pre-play abandonment: 5 min on the 2nd incident in 24 h, 30 min on the 3rd and later.                                                                                                                                                                                                                                                                                                                                                                   | Conservative; invite/local play remain available.                                                                                             | K2 cooldown           |
| P17 | Unsaved matches: backoff retries for **72 h**, then `stalled` — retained indefinitely, listed by an ops command, never silently deleted. Discard is an explicit, audited operator action.                                                                                                                                                                                                                                                                                          | Replaces H1's "delete after 7 days". The only copy is never destroyed by a timer.                                                             | Freeze (H1)           |
| P18 | Glicko-2 defaults stay (1500/350/0.06, τ 0.5, 24 h empty periods, provisional when effective RD > 110). No rating estimate at launch: pending, then confirmed. Proof E5 must not contradict them before R1 activation.                                                                                                                                                                                                                                                             | R1-D2 kept; R1-D3 estimate dropped to avoid corrections that look like bugs.                                                                  | R1 activation         |
| P19 | Leaderboard eligibility stays: effective RD ≤ 110, ≥ 10 processed rated games, one within 90 days, not excluded, current username. Proof E5 reports how many simulated players qualify; a truthful empty state ships either way.                                                                                                                                                                                                                                                   | V2 brief values; the risk is an empty board, handled by copy, not by lowering the bar blindly.                                                | R3                    |
| P20 | Leaderboard tie-break uses a non-identifying surrogate integer on `player_rating`, so keyset cursors need no encryption.                                                                                                                                                                                                                                                                                                                                                           | Removes R3's encrypted-cursor requirement.                                                                                                    | R3                    |
| P21 | Match statistics never block a save: a derivation error stores the match with `stats_json = NULL` and `stats_status = 'error'`; the backfill retries.                                                                                                                                                                                                                                                                                                                              | Fixes H4 §5, which currently drops the ledger write on a stats error.                                                                         | Freeze (H1, H4)       |
| P22 | Dhibco per processed rated event: win 3, draw 2, loss 1. Lifetime Dhibco = `3 × rated_wins + 2 × rated_draws + rated_losses`.                                                                                                                                                                                                                                                                                                                                                      | A pure read of `player_rating`; a loss still earns one; rebuilds and corrections need no extra code.                                          | G1a                   |
| P23 | Level thresholds in lifetime Dhibco, Heerka 1 to 10: 0, 10, 25, 45, 70, 100, 140, 190, 250, 320.                                                                                                                                                                                                                                                                                                                                                                                   | A first unlock after about four rated wins; Heerka 10 after roughly 110 wins.                                                                 | G1a                   |
| P24 | Titles: **Bilow** with no `player_rating` row or a provisional rating (P18); **Tartame** when not provisional and rating < 1600; **Xeeldheere** when not provisional and rating ≥ 1600, at full precision.                                                                                                                                                                                                                                                                         | Uses R1's own provisional rule, so the title and the provisional label always agree.                                                          | G1a                   |
| P25 | Period boards use East Africa Time, a fixed UTC+3 offset: a day starts at 00:00, a week on Monday 00:00, a month on the 1st 00:00. A match belongs to the period that contains its `ended_at`.                                                                                                                                                                                                                                                                                     | "Maanta" should mean today for most players.                                                                                                  | G1c                   |
| P26 | A period board lists active accounts with a current username and `excluded = 0` that have a processed rated event in the period. Order: Dhibco in the period descending, fewer games first, then `board_key`. Top 100.                                                                                                                                                                                                                                                             | An activity board needs no RD rule; `board_key` (P20) breaks ties without a user id.                                                          | G1c                   |
| P27 | Boards and stones are per viewer. A player sees their own set on their own device; an opponent never sees it during play. The public profile and share images show it.                                                                                                                                                                                                                                                                                                             | No protocol change and no readability risk for the opponent.                                                                                  | G1b                   |
| P28 | Share images are drawn on the device. Link previews keep R4's rule: username only, one static brand image.                                                                                                                                                                                                                                                                                                                                                                         | No image service to run or pay for.                                                                                                           | G1d                   |

### Open founder questions — only these

| ID  | Question                                                                                                                                  | Recommendation                                                       | Blocks                                                                                |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Q1  | Ship A3 in V2, and when?                                                                                                                  | Approved on 2026-11-14. Ship before public rated play.               | A3 must be live before wave-2 public rated enablement                                 |
| Q2  | Sponsor pilot surfaces, and may `result` appear after local games?                                                                        | P14: `lobby` + `result`, local included.                             | S1                                                                                    |
| Q3  | Inputs, not decisions: current weekly players and games, recurring community play times, comfortable monthly Cloudflare budget.           | Provide when known; the revision proceeds without them.              | Quick-match beta targets; cost alerts                                                 |
| Q4  | Somali glossary: every draft term in the glossary below, including the rating-status labels.                                              | Drafts below; one native review.                                     | Release of each surface (not spec freeze)                                             |
| Q5  | Commercial: prices, currency, contact channel (email/WhatsApp), content-policy list; also the `[EMAIL XIRIIRKA]` placeholder on `/legal`. | Treat the BRD §7 prices as hypotheses; approve before first booking. | Pilot wave start (BRD approval); first paid booking; S3 publication; `/legal` contact |

## Somali glossary drafts (Q4)

Drafts collected from the specs for one native review. Every string that uses
them stays behind the repository's `TODO(translation-review)` marker until
that review. Keep `shaxda`, `jare`, and `irmaan` unchanged.

| Term                            | Draft Somali                                             | Where it appears                                |
| ------------------------------- | -------------------------------------------------------- | ----------------------------------------------- |
| rated (game)                    | Tartan                                                   | Lobby, result, history, match page              |
| friendly (game)                 | Saaxiibtinimo                                            | Lobby, result, history, match page              |
| quick match                     | Kulan degdeg ah                                          | `/online`, queue, history mode label            |
| leaderboard                     | Miiska darajada                                          | `/leaderboard`, navigation                      |
| rating                          | Darajo                                                   | Result, profile, leaderboard                    |
| rank                            | Kaalin                                                   | Leaderboard, profile                            |
| history                         | Ciyaarahayga                                             | Navigation, `/history`                          |
| replay                          | Dib u daawo                                              | Match page viewer                               |
| pending                         | Waa la xisaabinayaa                                      | Result, history, match page                     |
| rating not counted              | Darajo laguma xisaabin                                   | Match page, history, result                     |
| rating removed                  | Darajada waa laga saaray                                 | Match page, history, result (R6 invalidation)   |
| being checked (held)            | Waa la hubinayaa                                         | Result, history, match page, profile            |
| rating corrected                | Darajada waa la saxay                                    | Rated match surfaces (R6)                       |
| ratings updating                | Darajooyinka waa la cusboonaysiinayaa                    | Leaderboard, profile, result (maintenance)      |
| provisional rating              | Darajo ku meel gaar ah                                   | Profile, leaderboard, player cards              |
| no rating yet                   | Weli darajo ma laha                                      | Profile, player cards                           |
| win / loss / draw               | Guul / Guuldarro / Barbaro; verbs Guuleystay / Khasaaray | History, leaderboard, head-to-head              |
| match statistics                | Tirakoobka ciyaarta                                      | Match page (H4)                                 |
| comeback                        | Soo kabasho                                              | Match statistics (H4)                           |
| qualified views                 | Muuqaallo la tiriyay                                     | Sponsor report (S2)                             |
| deleted member                  | Xubin la tirtiray                                        | Every place a deleted player appears            |
| sponsored (label)               | Waxaa kafaala qaaday                                     | Every sponsor placement                         |
| sponsor (noun)                  | Kafaala-qaade                                            | Admin copy, `/sponsor`                          |
| beginner (title)                | Bilow                                                    | Player cards, profile, leaderboard (G1)         |
| competitor (title)              | Tartame                                                  | Player cards, profile, leaderboard (G1)         |
| expert (title)                  | Xeeldheere                                               | Player cards, profile, leaderboard (G1)         |
| points                          | Dhibco                                                   | Home, result, profile, period boards (G1)       |
| level                           | Heerka                                                   | Home, profile, picker (G1)                      |
| today / week / month / all time | Maanta / Todobaad / Bil / Guud                           | Darajo filters (G1)                             |
| board / stones                  | Loox / Dhagax                                            | Picker (G1); the ten names of each are in G1 §7 |

## Retired terms

These names and phrases left the specs in the 2026-09-29 revision. The
consistency gates fail if any spec, the V2 brief, or the BRD uses them.

| Retired                                                    | Use instead                                                                    |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `competition_status`, `aborted`, `competitive` as a status | P1: a match either began (it has a row) or did not (no row)                    |
| `username_snapshot`                                        | P5: the current account row, or the neutral label                              |
| `matchSaved` message                                       | `matchStatus.save` (contracts §6.2)                                            |
| `replay_json`, `starting_player`, `first_advantage_how`    | `replay`, `starting_seat`, `first_advantage_by` (contracts §2.1)               |
| `pieces_a`, `captured_a` and their seat-B twins on `match` | `match_player.pieces_left` and `captured`                                      |
| `dailyCap`                                                 | no per-account daily cap at launch (P7)                                        |
| `lateLedgerEvent`                                          | nothing: ratings follow ingestion order, so a late save is the next event (P4) |
| "rated by default"                                         | friendly by default; rated by mutual consent (F1, P3)                          |
| "128 KiB" as the Durable Object value limit                | 2 MB for SQLite-backed objects (proof E4)                                      |
| "guest → account conversion", "exact DAU", "exact MAU"     | the metrics dictionary (contracts §9)                                          |
| "calendar month" as a sponsor period                       | 30 days (P14)                                                                  |

## Sample-match walkthrough (M1–M10)

The consistency pass (revision step 11) walked the canonical samples of
[`v2-contracts.md` §4.3](v2-contracts.md#43-canonical-sample-matches)
through every spec. Each spec states its own answers in its acceptance tests
(§9 or its "Sample matches" table); the cells below summarise them, and none
disagrees with §4.3. S1–S3 show, count, rate, replay, and delete no match, so
M1–M10 have no sponsor effect.

| ID  | Ledger (H1)                                 | History, match page, replay, stats (H2–H4)                                  | Rating (R2, R1, R6)                                                              | Public record (R3–R5)                                              | Counters (X1, K1)                                           | Deletion and queue (A3, K1, K2)                                 |
| --- | ------------------------------------------- | --------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------ | ----------------------------------------------------------- | --------------------------------------------------------------- |
| M1  | Row, `rated = 0`                            | A and B only, "Saaxiibtinimo"; everyone else gets the unknown-id 404        | `skipped:friendly`; no rating block; R6 refuses to invalidate it                 | Nothing public; the private head-to-head card lists it             | `online_started/completed_invite_account`; `saved_friendly` | Cannot occur in a quick room                                    |
| M2  | Row, B loses after 4 replay actions         | Public, "Tartan"; replay of 4 actions; stats `ok`                           | `processed` (new players: +162 / −162)                                           | A +1 win, B +1 loss; chart points; listed with deltas              | Started at the first placement, completed; `saved_rated`    | Quick-room twin QM2; K2: play began, no incident                |
| M3  | Row, `resignation` + `idle`, A loses        | Public, "Tartan", idle reason naming A; replay ends `R:A`; A's jare counted | `processed`, A scores 0                                                          | A +1 loss, B +1 win                                                | Completed by the claim; `saved_rated`                       | Quick-room twin QM5; K2: no incident                            |
| M4  | Row, written like M2                        | Public, "Darajo laguma xisaabin"; replayable                                | `skipped:pairCap`; a rebuild after an invalidation in its window may count it    | Listed with the label, no delta; records unchanged                 | `saved_rated`                                               | Quick-room twin QM3; K2: no incident                            |
| M5  | Row, draw, `drawTermination`                | Public, "Tartan", "Barbaro"; longest run 80                                 | `processed`, 0.5 each                                                            | +1 draw each; streak kind draw                                     | `saved_rated`                                               | K2: no incident                                                 |
| M6  | None                                        | No link; unknown-id 404                                                     | Never seen                                                                       | Nothing                                                            | Guest-suffixed counters only                                | Cannot occur in a quick room                                    |
| M7  | None (ended before play began)              | No link; unknown-id 404                                                     | Never seen                                                                       | Nothing                                                            | Created and joined only                                     | Quick-room twin QM1: no row, not a loss; K2: no incident        |
| M8  | Row unchanged                               | Public, "Darajada waa laga saaray"; replay and stats unchanged              | `processed`, then `skipped:invalidated` after the rebuild; a rescind restores it | Leaves both records and charts at the swap; still listed, labelled | `saved_rated`, unchanged by the invalidation                | No K2 effect                                                    |
| M9  | Rematch row, `rated = 0`, other seat starts | A and B only; the first game stays public                                   | `skipped:friendly`                                                               | Nothing public; the head-to-head card lists it                     | Rematch counts started and completed; `saved_friendly`      | Quick rooms refuse a friendly rematch (`ratedOnlyRematch`, QM6) |
| M10 | M2 unchanged                                | M2 public; B shown as "Xubin la tirtiray" everywhere, OG included           | A's and B's M2 events unchanged                                                  | `/u/B` 404; B leaves the leaderboard; A's record unchanged         | M2 still counted; B's activity rows age out (P12)           | A3: from the request B gets no tickets (P11); K2: no re-queue   |

## Remaining activation, implementation, and release checks

The freeze leaves the following checks open. The final column identifies the
implementation, activation, or release step each check controls.

| Item                        | Open                                                                                                                                                                                                                     | Blocks                                                                                         |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| Q1                          | Approved for V2 before public rated play.                                                                                                                                                                                | Wave-2 public rated enablement waits for A3 production verification.                           |
| Q2                          | Pilot surfaces and `result` after local games (default: P14)                                                                                                                                                             | S1                                                                                             |
| Q3                          | Weekly players and games, community play times, monthly Cloudflare budget                                                                                                                                                | Quick-match beta targets; billing alerts                                                       |
| Q4                          | One native review of the glossary drafts                                                                                                                                                                                 | Release of each surface that uses them                                                         |
| Q5                          | Prices, currency, contact channel, content policy, the `/legal` contact                                                                                                                                                  | Pilot wave start (BRD approval); first paid booking; S3 publication; the `/legal` contact line |
| E5                          | Passed the [rating simulation](v2-contracts.md#e5--small-community-rating-simulation). The cap leaves a material gain in the staged pair scenario.                                                                       | R1 and R3 activation                                                                           |
| E6                          | [Query study](v2-contracts.md#e6--query-plans-at-5000-matches-for-one-account) recorded. H2 passes. R3’s live query fails the budget. The [snapshot draft](evidence/r3-rank-snapshot-contract-draft.md) awaits adoption. | H2, R3, R4, and R5 implementation                                                              |
| V1.1-A/A2 production checks | Open browser checks in `docs/ops/v11a-a2-release-verification.md`                                                                                                                                                        | Calling V1.1-A/A2 production-verified                                                          |

## Contract changes after the freeze

A frozen promise changes only through an explicit contract-change commit that
edits `v2-contracts.md`, this register, and **every** consuming spec in the
same commit, and records the change in the log below. Wire changes stay
additive for cached PWA clients (`v2-contracts.md` §6).

## Change log

| Date       | Commit              | Change                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ---------- | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-09-25 | `e7ea9fb`           | V2 brief and 17 milestone spec drafts added.                                                                                                                                                                                                                                                                                                                                                                                                                |
| 2026-09-29 | `33df8b9`           | Spec revision plan rewritten (`docs/specs-revision-plan.md`).                                                                                                                                                                                                                                                                                                                                                                                               |
| 2026-09-29 | `c701d7b`           | Spec drafts formatted with Prettier.                                                                                                                                                                                                                                                                                                                                                                                                                        |
| 2026-09-29 | `caf614e`           | `/legal` describes the live accounts and D1 storage (revision step 1).                                                                                                                                                                                                                                                                                                                                                                                      |
| 2026-09-29 | `92b4179`           | This index and register created (step 2). P3 states the rematch rule it implies (M9).                                                                                                                                                                                                                                                                                                                                                                       |
| 2026-09-29 | `de7b0b2`           | Document authority reconciled: PRD §27, V2 brief §1, and the `AGENTS.md` pointer (step 3).                                                                                                                                                                                                                                                                                                                                                                  |
| 2026-09-29 | `9bf1963`           | The V1.1-A/A2 release record separates deployed from production-verified (step 10).                                                                                                                                                                                                                                                                                                                                                                         |
| 2026-09-29 | `cd85b1c`           | `v2-contracts.md` added (step 5) with proofs E1–E4. Refinements (contracts §13): `rateConsent.disclosureV`; rated rematch votes; hardened fence; narrow `match_rating`/`match_player_rating` tables; validation first with non-blocking `held`; the public record and `eligible_until` on `player_rating`; game→web hint; generated web entry wrapper; one owner for the shared e2e D1; stricter ledger checks.                                             |
| 2026-09-29 | `df3ee90`           | `docs/shaxda_brd.md` added (step 8).                                                                                                                                                                                                                                                                                                                                                                                                                        |
| 2026-09-29 | `ec7e350`           | Contracts tightened after the spec revisions: invalidation first in the decision order; `payload_hash` excludes the stats fields; H4's nightly stats backfill; `eligible_until` excludes exactly 90 days; kill-switch semantics; active browsers count every browser; K2's cooldown code, counter, and presence binding reserved; H1's ops token, limiter, route, and audit table. Retired terms, glossary drafts, and dependencies moved into this README. |
| 2026-09-29 | `2d3b199`…`e10d888` | H1, R2, R1, R6 (core/detect split), A3, X1, H2, H3, H4, R3, R4, R5, K1, and K2 revised, one commit each (steps 6–7).                                                                                                                                                                                                                                                                                                                                        |
| 2026-09-29 | `07e73da`…`27079e4` | BRD aligned with the sponsor specs; S1, S2, and S3 revised (step 8).                                                                                                                                                                                                                                                                                                                                                                                        |
| 2026-09-29 | `15e7c29`           | V2 brief rewritten against the revised specs; the BRD owns its planning inputs (step 9).                                                                                                                                                                                                                                                                                                                                                                    |
| 2026-09-29 | `5c6d76a`           | Cross-spec drift resolved and the M1–M10 walkthrough recorded (step 11). Contracts: one lease and time per job (§10.1), an R6-detect row, K2's cooldown-row alarm, K1's rollout, H4's rollout; register: P7 stated per game, Q4 and Q5 wording.                                                                                                                                                                                                             |
| 2026-09-29 | —                   | Contracts and all 17 specs frozen at `5c6d76a`; release-only items listed (step 12).                                                                                                                                                                                                                                                                                                                                                                        |
| 2026-12-06 | `cca47f2`           | AI1 AI Opponent spec added outside the V2 waves. F8 overridden in part: an on-device AI opponent is allowed, and AI games are never rated or saved. V2 brief §5 and §16 updated.                                                                                                                                                                                                                                                                            |
| 2026-12-06 | —                   | AI1 frozen at `cca47f2` and activated for local implementation.                                                                                                                                                                                                                                                                                                                                                                                             |
| 2026-12-06 | —                   | G1 Progression spec drafted outside the V2 waves: titles, Dhibco points, levels, ten boards and ten stone sets, day, week, and month boards, and share images. F8 overridden in part by the founder. V2 brief §5 and §16 and the mobile prompt updated. Not frozen and not activated.                                                                                                                                                                       |
| 2026-12-06 | —                   | Contract change for the G1 freeze, in one commit: F9 and P22–P28 added; `player_cosmetic`, its access rows, its deletion rule, and `PROGRESSION_ENABLED` added to the contracts (§2.6, §5, §8, §10.3, §11); R3, R4, and A3 point at G1. All wire changes are additive. Codex builds G1 where it can (G1 §8).                                                                                                                                                |
| 2026-12-06 | —                   | G1 frozen at `9a8e46d`. No G1 milestone is activated.                                                                                                                                                                                                                                                                                                                                                                                                       |
| 2026-12-06 | —                   | G1a activated for local implementation. Its API v1 route and app slices wait for mobile M0; profile fields wait for R4.                                                                                                                                                                                                                                                                                                                                     |
