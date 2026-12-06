# AI1 — AI Opponent (Spec)

| Field      | Value                                                                           |
| ---------- | ------------------------------------------------------------------------------- |
| Status     | `frozen@cca47f2` (see [README](README.md#spec-index))                           |
| Wave       | Outside the V2 waves. On-device scope for the mobile app (founder, 2026-12-06). |
| Depends on | `packages/game-engine` only                                                     |
| Register   | F8 (overridden in part on 2026-12-06)                                           |
| Contracts  | None. AI games never reach the ledger, ratings, or the wire protocol.           |
| Touches    | `packages/ai` (new)                                                             |

AI1 is a computer opponent that runs on the player's device. It chooses its
actions by looking ahead through the real rules engine and scoring the
positions it reaches with a hand-written formula. It uses no training, no
model file, and no network. [`docs/shaxda_game.md`](../shaxda_game.md) is
authoritative for the rules it plays by.

This spec covers the decision-making package only. The screen that lets a
player choose a level and play against it belongs to the surface that
consumes the package.

## 1. Outcome and non-goals

**Outcome.** `@shaxda/ai` returns one legal engine action for whoever must
act, at one of two difficulty levels, quickly enough to play on a phone.

### Must

1. `chooseAction(state, options)` returns an action that the engine's
   `applyAction` accepts in every phase: placement, initial removal,
   movement, capture, and the space-making turn for a blocked opponent.
2. Two levels: `fudud` (easy) and `adag` (hard). The names are Somali drafts
   and go through the Q4 native review with the rest of the glossary.
3. The same position, level, seed, and node budget always give the same
   action, so any decision can be replayed in a test.
4. `adag` looks ahead one depth at a time and stops at a budget counted in
   positions. The host may also pass a wall-clock cap. When either runs out
   it answers with the best action from the last depth it finished.
5. `fudud` makes the mistakes a beginner makes (§4).
6. The AI never resigns.
7. An arena plays the levels and reference bots against each other. Changes
   to the search and the scoring formula are judged by its results: a change
   that loses is not kept.

### Must not

- Import anything except `@shaxda/game-engine`. No Svelte, DOM, Cloudflare,
  D1, Zod, or `packages/shared`.
- Re-implement the rules. Every action comes from the engine's
  `legalActions`, and every position from `applyAction`. A faster internal
  board is allowed later only with a fuzz test proving it always agrees with
  the engine.
- Run on a server or call the network.
- Rate AI games, write them to the match ledger, or count them as online
  games. This keeps F8's persistence rule intact.

### Not in this spec

- The level picker, the play screen, and where the AI is first playable.
- Running the search off the UI thread. The host owns that; the budget
  options in §2 exist so it can.
- A third level. Difficulty is a setting, so one can be added later if
  players get stuck between the two.
- An opening book, an endgame database, and self-play training. Self-play is
  a separate learning project with no schedule.

## 2. Package and API

`packages/ai` is pure TypeScript and sits beside the engine:

```ts
type AiLevel = "fudud" | "adag";

interface ChooseActionOptions {
  level: AiLevel;
  seed: number;
  maxNodes?: number; // adag only; default 150,000 positions
  timeBudgetMs?: number; // adag only; makes the result device-dependent
  now?: () => number; // clock for timeBudgetMs; default Date.now
}

function chooseAction(
  state: GameState,
  options: ChooseActionOptions,
): GameAction;
```

`chooseAction` acts for whoever the engine says must act. During a capture
that is the player who formed the jare. When the player to move is blocked,
it is the opponent, who must make space
([`docs/shaxda_game.md`](../shaxda_game.md) §18). It throws when the game is
over.

The package also exports its parts for tests and tools: `findBestAction`
(the search), `scoreActions` (exact scores for every action at a fixed
depth), `evaluate` and `features` (the scoring formula), and
`@shaxda/ai/arena`.

## 3. How it decides

**Look-ahead.** The search tries each action, each reply, and so on to a
fixed depth, assuming both sides pick what is best for them (minimax with
alpha-beta cut-offs). Depth counts single actions, so a jare move and its
capture are two. Turns do not strictly alternate in Shaxda, so the search
asks the engine who acts in each position. It never stops in the middle of
a capture. A win found sooner scores higher than the same win found later.
Draws by repetition and by the 80-turn rule come from the engine state, so
the search sees them.

**Scoring formula.** At the end of a line of look-ahead, the position is
scored for one player as that player's total minus the opponent's:

| Counted                                                         | Points | When                          |
| --------------------------------------------------------------- | ------ | ----------------------------- |
| Piece on the board                                              | 100    | Always                        |
| Empty point next to an own piece                                | 3      | From initial removal on       |
| Two in a line with the third point empty                        | 8      | Placement                     |
| The same, and an own piece can step into the empty point        | 90     | From initial removal on       |
| The same, and no own piece can reach the empty point yet        | 4      | From initial removal on       |
| Complete jare that can open, where the opponent can block       | 15     | From initial removal on       |
| Complete jare that can open and re-form unblocked (irmaan, §17) | 45     | From initial removal on       |
| Holding first advantage                                         | 40     | Placement and initial removal |

The weights are named constants in `packages/ai/src/evaluate.ts`. §5 records
which of them the arena has confirmed.

## 4. Levels

| Level   | Meaning | How it plays                                                                                                                                                                                                                                                                                                  |
| ------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `fudud` | Easy    | Half of its turns are careful: it uses the full formula and considers the opponent's reply. The other half are careless: it looks one action ahead and counts only pieces and room to move. It adds up to ±40 points of doubt to every score, and on 1 turn in 20 it plays any legal action without thinking. |
| `adag`  | Hard    | Looks as deep as its budget allows: 150,000 positions by default, about one and a half seconds on an Apple M1. The host lowers the budget or sets a time cap on slower devices.                                                                                                                               |

`fudud` almost always takes its own jare and misses the opponent's threat
on a careless turn. That matches how a beginner plays.

## 5. Evidence

Measured on 2026-12-06 on an Apple M1 with the arena, using the engine
as-is. Arena games are fully seeded, so they repeat exactly.

### 5.1 Speed

One `adag` decision at the default budget of 150,000 positions:

| Stage                    | Depth reached | Time        |
| ------------------------ | ------------- | ----------- |
| Placement, first half    | 5             | about 0.5 s |
| Placement, last quarter  | 10            | about 1.4 s |
| Initial removal          | 9 to 10       | about 1.5 s |
| Movement, first turns    | 9 to 11       | about 1.5 s |
| Movement, middle of game | 7 to 8        | about 1.5 s |

`fudud` answers in a few milliseconds.

### 5.2 Strength

Twenty games per pairing unless noted, with two random opening actions.
Seats and the starting player alternate. "Look-2" and "look-4" are
reference bots that look exactly that many actions ahead with the full
formula. "Greedy" takes a jare when it sees one and otherwise plays at
random.

| Pairing                                                 | Wins | Draws | Losses |
| ------------------------------------------------------- | ---- | ----- | ------ |
| `fudud` vs random                                       | 20   | 0     | 0      |
| `fudud` vs greedy                                       | 17   | 0     | 3      |
| `fudud` vs look-2                                       | 1    | 1     | 18     |
| `adag` (20,000 positions) vs `fudud`                    | 20   | 0     | 0      |
| `adag` (20,000 positions) vs look-2                     | 19   | 0     | 1      |
| `adag` (20,000 positions) vs look-4                     | 16   | 0     | 4      |
| `adag` (150,000 positions) vs look-4, 10 games          | 8    | 0     | 2      |
| `adag` (150,000) vs `adag` (20,000 positions), 10 games | 5    | 0     | 5      |

The larger budget did not beat the smaller one in 10 games. That is too
few games to tell whether budget matters above 20,000 positions, so it is an
open item in §7.

Repeat these matches with `pnpm --filter @shaxda/ai arena`.

### 5.3 Weights

Each row is a match between two look-4 bots that differ in one weight. A
result within about 7 points of 50% over 200 games, or 10 points over 100
games, is noise. The 100-game rows were measured while a closable pair was
still worth 30.

| Question                                            | Games | Result                   | Decision                    |
| --------------------------------------------------- | ----- | ------------------------ | --------------------------- |
| Do the pair terms help at all?                      | 100   | With them scored 72%     | Keep the terms              |
| Closable pair worth 90 instead of 30?               | 200   | 90 scored 63%            | Use 90                      |
| Closable pair worth 120 or 150 instead of 90?       | 200   | 56% and 52%              | Stay at 90 (see below)      |
| Does the first-advantage term help?                 | 100   | With the term scored 61% | Keep at 40                  |
| Do the two irmaan terms help (closable pair at 90)? | 200   | Without them scored 48%  | No clear effect; kept as is |
| Room to move worth 6 instead of 3?                  | 200   | 6 scored 47%             | No clear effect; stay at 3  |
| Placement pair worth 24 instead of 8?               | 100   | 8 scored 64%             | Stay at 8                   |

A closable pair must stay worth less than a piece. At 120 a shallow search
preferred keeping a jare threat to making the capture.

### 5.4 What this does not show

No person has played against either level, and nothing has been measured
on a phone. Both are open items in §7.

## 6. Acceptance tests

1. **Legality fuzz.** Across mixed AI and random games, both levels return
   an action that `applyAction` accepts in every phase, and never a
   resignation.
2. **Tactics.** `adag` takes a jare that is available, blocks a jare threat
   it can stop, finishes a game it can win by jare, captures a piece that
   removes the opponent's jare threat, and makes space for a blocked
   opponent.
3. **Replay.** The same position, level, seed, and node budget give the same
   action. Different seeds give varied play.
4. **Budget.** The search stays inside its node budget, looks deeper with a
   larger one, and answers at once when the host's clock says time is up.
5. **Scoring formula.** One player's score is always the negative of the
   other's. Each counted idea in §3 has its own test.
6. **Strength gates**, checked by seeded matches in the test suite:
   `fudud` beats random play, `fudud` loses to a bot that looks two actions
   ahead, and `adag` beats `fudud` on a small budget.

## 7. Open items

| Item                 | Open                                                                                                 | Blocks                        |
| -------------------- | ---------------------------------------------------------------------------------------------------- | ----------------------------- |
| Human play-testing   | Nobody has played it yet. Strong players must judge `adag`, and beginners must judge `fudud`.        | Calling either level finished |
| Phone speed          | The phone's JavaScript engine is slower than the Mac used in §5. Measure on a low-end Android phone. | Choosing the shipped budgets  |
| First playable place | A hidden test page on the website, or the mobile app.                                                | Human play-testing            |
| Budget and strength  | 150,000 positions did not beat 20,000 in 10 games (§5.2). Play more games before choosing budgets.   | Choosing the shipped budgets  |
| Level names          | `fudud` and `adag` are drafts.                                                                       | Release of the level picker   |
| Irmaan weights       | The two irmaan terms showed no clear effect at look-4 (§5.3). Test them at a deeper look-ahead.      | Nothing; a tuning task        |
