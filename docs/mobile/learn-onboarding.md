# Learn onboarding (mobile)

Status: built on branch `claude/learn-onboarding-fd154a` (2026-12-08). The
plan below was written before the build and then kept up to date. The whole
flow was walked on the iOS Simulator: 8 min 09 s from the first lesson to a
won first game (§12).

## 1. Goal

A person who has never seen Shaxda opens the app and, 5–10 minutes later, has
finished a real game on their own. They know how to:

- place a stone;
- move a stone;
- form a jare and capture;
- handle the full board (each player removes one stone);
- win (the opponent has fewer than 3 stones).

The old tutorial showed a paragraph of rules and asked the player to tap the
points a script named. The player followed instructions and made no decisions.

## 2. How good games teach, and what we take from them

| Pattern in strong mobile onboarding                             | What we do                                                                                             |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Learn by doing; the first tap happens within seconds            | Every beat opens on a board with one thing to do. No intro screens.                                    |
| One idea per step                                               | A beat teaches one idea. A step inside a beat is one action.                                           |
| Limit the choices so the player cannot get lost                 | A step accepts a filtered set of the engine's legal actions. A pulsing ring marks the target.          |
| Wrong taps cost nothing and explain themselves                  | The stone does not move, the ring pulses, and one line says what to do. Nothing is lost or reset.      |
| Short text                                                      | One coach line per step, 15 words or fewer where Somali allows. No paragraphs.                         |
| Release control gradually: shown, then prompted, then free      | Early steps mark the target. Later steps ask the player to find it and mark it only after a miss.      |
| A first match the player is likely to win, with help on request | The first game is a full real game against a softer training partner, with a coach and a hint button.  |
| Reward each small success                                       | The board's own jare glow, capture flight, haptics and sounds play. The coach confirms in one line.    |
| Skip and resume                                                 | Each beat can be skipped. Progress is saved after every beat. The first game is saved after each move. |

## 3. What a basic game needs

From `docs/shaxda_game.md`, in the order a player meets it:

| Rule                                                 | Section  | Needed for a first game? | Where it is taught           |
| ---------------------------------------------------- | -------- | ------------------------ | ---------------------------- |
| Placement, alternating turns                         | §9       | Yes                      | Beat 1                       |
| Jare (three in a line), blocking one                 | §14      | Yes                      | Beat 2                       |
| First advantage (horrayn)                            | §10      | One sentence             | Beat 3, when it takes effect |
| Board full, each removes one                         | §11      | Yes                      | Beat 3                       |
| Movement: one step along a line                      | §12, §13 | Yes                      | Beat 4                       |
| A new jare in movement captures one stone            | §14      | Yes                      | Beat 5                       |
| A standing jare does not capture again (open, close) | §16      | Yes                      | Beat 6                       |
| Win below 3 stones                                   | §19      | Yes                      | Beat 6                       |
| Irmaan                                               | §17      | No                       | Optional lesson              |
| Blocked player, space-making                         | §18      | No (rare)                | Optional lesson              |
| Draws                                                | §18.1    | No (rare)                | Optional reading card        |

**Why open-and-close is in the core.** The task brief lists repeated jare as
a possible optional rule. §23 of the game guide calls expecting a second
capture from an unchanged jare the common beginner mistake, and opening and
closing a jare is how captures after the first are made. A player who does not
know it stalls in their first game. So it is one 35-second beat, and the same
beat ends in the winning capture, which teaches the win condition.

## 4. The curriculum

The player is always seat A (dark stones, bottom of the board). The opponent
is seat B and plays by itself after a short pause.

| #   | Beat (id)                      | The player does                                                                                                                             | Budget        |
| --- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| 1   | Dhig (`dhig`)                  | Places two stones on an empty board, anywhere; every point pulses for the first one. The opponent answers each.                             | 0:25          |
| 2   | Jare (`jare`)                  | Completes three in a line (marked). Then blocks the opponent's two in a line (marked).                                                      | 0:35          |
| 3   | Looxa buuxa (`buuxa`)          | Places their last stone. The board is full. Removes one opponent stone of their choice; the opponent removes one. Two points are now empty. | 0:40          |
| 4   | Dhaqaaq (`dhaqaaq`)            | Moves a marked stone one step (the board shows where it can go). Then moves any stone.                                                      | 0:30          |
| 5   | Qabasho (`qabasho`)            | Finds the one move that makes a jare (marked only after a miss). Captures any opponent stone.                                               | 0:30          |
| 6   | Fur oo xir, guul (`guul`)      | Opens the standing jare, waits for the opponent's move, closes it, captures. The opponent drops below 3 stones: the player wins.            | 0:35          |
| 7   | Ciyaartaada koowaad (`ciyaar`) | Plays a full game from an empty board against the training partner, with a coach line and a hint button.                                    | 4:00–5:30     |
|     | Moving between beats           | One "Xiga" tap after each beat.                                                                                                             | 0:20          |
|     | **Total**                      |                                                                                                                                             | **7:30–9:00** |

Game length comes from simulation with the arena in `packages/ai`: a full
game against `fudud` takes about 60–70 actions by both seats together (24
placements, 2 removals, and 35–45 moves and captures).

Measured on the simulator (§12): the six lessons took 3:07 and the first
game 5:03, 8:09 in all.

### Step kinds

A beat is a list of steps over one position.

- **do**: the player acts. The step accepts either one expected action or any
  legal action that passes a filter. The set it accepts is always a subset of
  `legalActions(state)`.
- **reply**: the opponent acts after a short pause. The action is chosen from
  `legalActions(state)` by a function of the position, so it is legal whatever
  the player chose before.

Every action is applied with `applyAction`. Positions that start in placement
are built by replaying a placement log through the engine. Sparse movement
positions are written as state fixtures, the way `packages/shared` already does
for `learningFixtures`, and a test validates each one with `gameStateSchema`.

### Mistakes

| The player                                       | What happens                                                                                                           |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| Taps a point the step does not accept            | Nothing moves. The target ring appears (or pulses harder) and the coach shows the step's one-line nudge. It is spoken. |
| Taps something the rules forbid (in a free step) | The board's usual invalid feedback (shake, haptic, sound) and the game's own message for that reason.                  |
| Misses twice or more                             | The same nudge stays. The ring stays on. There is no fail state and no reset.                                          |
| Leaves the screen                                | The current beat restarts from its start position next time. Finished beats stay finished.                             |

A tap that is legal in the rules but outside the step never plays the
"invalid" shake, so the player does not learn that a legal move is illegal.

## 5. The guided first game (beat 7)

A full game from an empty board, under the real rules, on the same engine as
every other game.

- **Opponent: the training partner** (`sparring.ts`). The screen names it
  "Tababare", not "fudud". Each turn it draws a number:
  - 70% of turns (`QUIET_SHARE`) are quiet: a random legal action that does
    not complete a jare, or any legal action when every one does;
  - the other 30% are serious, but only while it has fewer stones on the
    board than the learner. Then it plays a real `fudud` move (`chooseAction`
    in `packages/ai`). When it is level or ahead, that turn is quiet too.

  So it does not run away with the game, and it fights back once the
  learner is ahead. Every action is still one of the engine's legal actions.

  This replaced a first version (70% random, 30% `fudud`, whatever the
  score). On the simulator that version was beating me 9 stones to 6 after
  46 actions, and in simulation a careless beginner lost to it more often
  than not. Both versions, 100 games per cell, learner in seat A, arena in
  `packages/ai`:

  | Learner                                         | First version (win / loss / draw) | Now (win / loss / draw) | Length now (median, 90th pct.) |
  | ----------------------------------------------- | --------------------------------- | ----------------------- | ------------------------------ |
  | Random legal action every turn                  | 6 / 89 / 5                        | 51 / 0 / 49             | 181, —                         |
  | `greedyBot` on half the turns, random otherwise | 54 / 43 / 3                       | 93 / 0 / 7              | 95, 129                        |
  | `greedyBot` every turn                          | 71 / 26 / 3                       | 94 / 0 / 6              | 78, 99                         |
  | Depth-2 hint on 1 turn in 4, `greedyBot` else   | 91 / 9 / 0                        | 98 / 0 / 2              | 69, 92                         |

  Length is actions by both seats together. A learner who plays at random
  did not lose once in 100 games, but half of those games ended without a
  winner; the coach line and the hint are there to stop that. The simulated
  partner differs from the app's in one detail: in the app a quiet turn also
  avoids the first jare of the placement. Plain `fudud` is too hard for a
  first game.

- **Coach line.** One line above the board, chosen from the position:
  1. the player must capture or remove: say so;
  2. the opponent is blocked: ask the player to make space;
  3. the player can make a jare now: say so and suggest the move;
  4. the opponent can make a jare next turn **and the player has an action
     that stops it**: warn and suggest the block. A threat nobody can stop
     is not announced; it only crowded out more useful lines;
  5. the player has a standing jare: remind them to open and close it;
  6. otherwise the plain instruction for the phase.

  The coach marks its suggestion by itself the first three times
  (`AUTO_MARKS`); after that it only says the line and the player asks for
  the mark. In placement, jares and threats are only mentioned until the
  first jare is made, because later placement jares win nothing.

- **Hint button ("Tilmaan").** Marks one good action: the coach's own
  suggestion when it has one, otherwise the choice of a depth-2 search from
  `packages/ai` (`findBestAction`). It is always available and never plays
  the move for the player.
- **Events.** When the phase changes (board full, movement begins) or the
  opponent captures, the coach says what happened in one line.
- **Refused taps.** A tap the rules forbid shakes the board and shows the
  game's own reason under the coach line.
- **End.** Win: a short celebration line and two buttons, "play the computer"
  (`/local/ai`) and "more rules". Loss or draw: "try again" first, "finish"
  second. About 3 first games in 100 end in a draw, some of them right after the
  board fills (a blocked player whose only release would complete a jare); the
  coach then adds the game's own reason. The guide counts as finished when the game ends, whatever the
  result, or when the player skips the beat.
- **Resume.** The game is saved after every action. Coming back to the guide
  reopens the same position.

## 6. Optional: "Xeerar dheeraad ah"

Listed on `/learn` under the main path. None of it is needed to finish the
guide.

- **Irmaan** (lesson): the player's open jare cannot be blocked; they close it
  and capture.
- **Xannibaad** (lesson): the opponent has no move; the player must make
  space, and the game goes on.
- **Barbaro** (reading card): the draw rules in two lines.

## 7. Skip, resume, return

- **First launch.** The home screen shows the offer card above the play
  modes: start, or "I know the game". Starting does not dismiss the card. It stays as "continue" until
  the guide is finished or the player dismisses it.
- **Experienced player.** One tap on "I know the game" removes the card for
  good. Nothing else in the app waits on the tutorial.
- **Inside the guide.** A segmented bar shows the seven beats. "Ka bood"
  skips the current beat without marking it done.
- **Resume.** `/learn/hage` opens the first beat that is not done. When all
  are done it starts again from beat 1 (this is the "replay" entry on the
  Adiga tab).
- **Single beats.** `/learn` lists every beat with its done mark; each opens
  on its own at `/learn/<id>`.
- **Storage.** AsyncStorage, the same `shaxda:learn:v1:` keys as before: one
  flag per finished beat, `offered`, `hage`, and the saved first game.

Routes do not change (`/learn`, `/learn/[lesson]`; the navigation map is
frozen).

## 8. Accessibility

- The coach line is a polite live region and is also announced, so VoiceOver
  and TalkBack speak each new instruction. The spoken form adds the names of
  the marked points, because a pulsing ring is invisible to a screen reader.
- The board keeps its own announcements for every action
  (`packages/i18n/src/board-a11y.ts` and `messages.so.localGame.announce`).
- Reduce Motion: the target ring is drawn without the pulse.
- The opponent's pause is pacing, not motion; it stays.
- Buttons are at least 44 pt high.

## 9. Code layout

All in `mobile/src/features/learn/`.

| File                    | What                                                                                                 |
| ----------------------- | ---------------------------------------------------------------------------------------------------- |
| `positions.ts`          | Start positions.                                                                                     |
| `curriculum.ts`         | The beats and their steps, as data.                                                                  |
| `lessonEngine.ts`       | Pure functions: which actions a step accepts, what a tap means, the opponent's reply.                |
| `coach.ts`              | Pure functions for the first game: jare chances, threats, the coach line, the hint.                  |
| `sparring.ts`           | The training partner.                                                                                |
| `progress.ts`           | Storage.                                                                                             |
| `LessonScreen.tsx`      | The guided run: progress bar, skip, moving between beats.                                            |
| `LessonBeat.tsx`        | Runs one scripted beat.                                                                              |
| `FirstGame.tsx`         | The coached game.                                                                                    |
| `useGuidedSelection.ts` | Turns taps and drags into the actions a step accepts.                                                |
| `learnUi.tsx`           | Every visual piece: `CoachBubble`, `Spotlight`, `LessonProgress`, `SideChip`, buttons. Re-skin here. |
| `TutorialOffer.tsx`     | The home-screen card.                                                                                |

Copy is in `packages/i18n/src/learn-onboarding.ts`, exported as
`@shaxda/i18n/learn-onboarding`.

The look uses the existing tokens in `mobile/src/theme`. The frozen board API
does not change: the target ring is an overlay drawn above the board from
`POINT_COORDS` in `@shaxda/board`.

Changes outside the learn feature:

- `mobile/src/features/local/BoardWithTrays.tsx` takes an optional `overlay`
  (the target ring).
- `mobile/src/home/HomeScreen.tsx` shows the offer card above the play modes
  instead of below them.
- `mobile/src/home/home.test.tsx` and
  `mobile/src/features/local/PlayerRail.test.tsx` follow the new card and the
  new lesson screen.
- `mobile/maestro/tutorial.yaml` follows the new flow.
- The old `lessons.ts` is deleted. The shared fixtures it used stay.

No new dependencies.

## 10. Not in this work

- The web `/learn` page stays a reading page.
- No change to `fudud` or `adag`.
- No auto-start on first launch; the home card stays the entry.

## 11. Somali review

Every string below is new. All of them are in
`packages/i18n/src/learn-onboarding.ts`, under the keys shown, and all are
marked `TODO(translation-review)`. No existing string changed.

What the reviewer should check:

- The coach speaks to one beginner, informally (`adiga`), in short sentences.
- "Kan kale" is the opponent everywhere in the tutorial.
- "Dhalaalaya" / "dhalaalaysa" means the pulsing ring on a stone or a point.
- "Dhibcaha" means the small dots the board shows where a chosen stone may go.
- "Sadar" is a line of three points, as in the existing rules page.
- "Fur" and "xir" are opening and closing a jare.
- The terms shaxda, jare, irmaan, horrayn, qabasho and xannibaad are kept.

| Key                              | Somali                                                                                                                 | Intended meaning                                                                                                |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `offer.title`                    | Ma ku cusub tahay Shaxda?                                                                                              | New to Shaxda?                                                                                                  |
| `offer.body`                     | Ku baro 7 tallaabo oo gaagaaban, kuna dhammee ciyaartaada koowaad.                                                     | Learn it in 7 short steps and finish your first game.                                                           |
| `offer.start`                    | Bilow casharka                                                                                                         | Start the lesson                                                                                                |
| `offer.resume`                   | Sii wad casharka                                                                                                       | Continue the lesson                                                                                             |
| `offer.skip`                     | Waan aqaan ciyaarta                                                                                                    | I know the game                                                                                                 |
| `index.intro`                    | Shaxda ku baro adigoo ciyaaraya. Tallaabo kasta adiga ayaa dhagaxa dhigaya ama dhaqaajinaya.                           | Learn Shaxda by playing. In every step you place or move the stone yourself.                                    |
| `index.start`                    | Bilow casharka                                                                                                         | Start the lesson                                                                                                |
| `index.resume`                   | Sii wad casharka                                                                                                       | Continue the lesson                                                                                             |
| `index.restart`                  | Ku celi casharka                                                                                                       | Repeat the lesson                                                                                               |
| `index.pathHeading`              | Casharka                                                                                                               | The lesson (heading above the seven steps)                                                                      |
| `index.done`                     | La dhammeeyey                                                                                                          | Finished (mark after a lesson's name)                                                                           |
| `index.moreHeading`              | Xeerar dheeraad ah                                                                                                     | More rules                                                                                                      |
| `index.moreIntro`                | Xeerarkani waa dhif. Baro markaad hal ama laba ciyaar dhammayso.                                                       | These rules are rare. Learn them once you have finished a game or two.                                          |
| `index.drawTitle`                | Barbaro                                                                                                                | Draw                                                                                                            |
| `index.drawBody`                 | Ciyaartu waa barbaro haddii 80 wareeg ay dhammaadaan qabasho la'aan, ama haddii isla boos uu 3 jeer soo noqdo.         | The game is a draw if 80 turns pass without a capture, or if the same position comes back 3 times.              |
| `ui.next`                        | Xiga                                                                                                                   | Next (button)                                                                                                   |
| `ui.skip`                        | Ka bood                                                                                                                | Skip (button)                                                                                                   |
| `ui.finish`                      | Dhammee                                                                                                                | Finish (button)                                                                                                 |
| `ui.again`                       | Mar kale isku day                                                                                                      | Try again (button)                                                                                              |
| `ui.progress`                    | Tallaabo {current} ee {total}                                                                                          | Step {current} of {total} (spoken for the progress bar)                                                         |
| `ui.waiting`                     | Kan kale ayaa ciyaaraya…                                                                                               | The other player is playing…                                                                                    |
| `ui.hint`                        | Tilmaan                                                                                                                | Hint (button)                                                                                                   |
| `ui.you`                         | Adiga                                                                                                                  | You                                                                                                             |
| `ui.opponent`                    | Kan kale                                                                                                               | The other player                                                                                                |
| `ui.trainer`                     | Tababare                                                                                                               | Trainer (name of the first-game opponent)                                                                       |
| `ui.onBoard`                     | Looxa                                                                                                                  | On the board (stone count)                                                                                      |
| `ui.inHand`                      | Gacanta                                                                                                                | In hand (stone count)                                                                                           |
| `ui.markedPoints`                | Barta la calaamadeeyay: {points}.                                                                                      | The marked point(s): {points}. (spoken only)                                                                    |
| `beats.dhig.title`               | Dhig                                                                                                                   | Place                                                                                                           |
| `beats.dhig.first`               | Taabo bar si aad dhagax u dhigto.                                                                                      | Tap a point to place a stone.                                                                                   |
| `beats.dhig.second`              | Kan kale ayaa isna dhigay. Mid kale dhig.                                                                              | The other player placed one too. Place another.                                                                 |
| `beats.dhig.nudge`               | Taabo bar bannaan.                                                                                                     | Tap an empty point.                                                                                             |
| `beats.dhig.done`                | Sidaas ayaa la isugu beddelaa ilaa looxu buuxsamo. Midkiiba wuxuu leeyahay 12 dhagax.                                  | Turns alternate like this until the board is full. Each player has 12 stones.                                   |
| `beats.jare.title`               | Jare                                                                                                                   | Jare                                                                                                            |
| `beats.jare.complete`            | Saddex dhagax oo hal sadar ku toosan waa jare. Buuxi sadarka!                                                          | Three stones in one straight line are a jare. Fill the line!                                                    |
| `beats.jare.completeNudge`       | Dhig barta dhalaalaysa si saddexdu u toosmaan.                                                                         | Place on the glowing point so the three line up.                                                                |
| `beats.jare.block`               | Jare! Hadda fiiri: kan kale laba ayuu isku xigsiiyay. Ka hortag!                                                       | Jare! Now look: the other player has two in a row. Stop them!                                                   |
| `beats.jare.blockNudge`          | Dhig barta dhalaalaysa si uusan jare u samayn.                                                                         | Place on the glowing point so they cannot make a jare.                                                          |
| `beats.jare.done`                | Dhigistu waa sidaas: jare samee, kan kalena ka hortag.                                                                 | That is placement: make a jare, and stop the other player's.                                                    |
| `beats.buuxa.title`              | Looxa buuxa                                                                                                            | The full board                                                                                                  |
| `beats.buuxa.last`               | Dhig dhagaxaaga ugu dambeeya.                                                                                          | Place your last stone.                                                                                          |
| `beats.buuxa.lastNudge`          | Taabo mid ka mid ah baraha bannaan.                                                                                    | Tap one of the empty points.                                                                                    |
| `beats.buuxa.remove`             | Looxu waa buuxsamay! Hadda midkiiba hal dhagax ayuu ka saaraa kan kale. Ka saar mid.                                   | The board is full! Now each player removes one of the other's stones. Remove one.                               |
| `beats.buuxa.removeNudge`        | Taabo dhagax uu kan kale leeyahay.                                                                                     | Tap a stone that belongs to the other player.                                                                   |
| `beats.buuxa.done`               | Adigaa hore wax u saaray, waayo jarihii ugu horreeyay adigaa sameeyay. Taasi waa horrayn. Hadda laba bar ayaa bannaan. | You removed first because you made the first jare. That is horrayn (first advantage). Now two points are empty. |
| `beats.dhaqaaq.title`            | Dhaqaaq                                                                                                                | Move                                                                                                            |
| `beats.dhaqaaq.first`            | Taabo dhagaxa dhalaalaya, kadibna mid ka mid ah dhibcaha.                                                              | Tap the glowing stone, then one of the dots.                                                                    |
| `beats.dhaqaaq.firstNudge`       | Marka hore taabo dhagaxa dhalaalaya.                                                                                   | First tap the glowing stone.                                                                                    |
| `beats.dhaqaaq.second`           | Hadda adigu dooro: dhaqaaji dhagax kasta, hal tallaabo.                                                                | Now you choose: move any stone, one step.                                                                       |
| `beats.dhaqaaq.secondNudge`      | Taabo dhagaxaaga, kadibna bar bannaan oo ku xigta.                                                                     | Tap your stone, then an empty point next to it.                                                                 |
| `beats.dhaqaaq.done`             | Waa sax! Dhagaxu wuxuu u dhaqaaqaa barta ku xigta ee bannaan. Boodis ma jirto.                                         | Correct! A stone moves to the next empty point. There is no jumping.                                            |
| `beats.qabasho.title`            | Qabasho                                                                                                                | Capture                                                                                                         |
| `beats.qabasho.find`             | Hal dhaqaaq ayaa jare kuu samaynaya. Raadi!                                                                            | One move makes you a jare. Find it!                                                                             |
| `beats.qabasho.findNudge`        | Dhaqaaji dhagaxa dhalaalaya si saddexdu u toosmaan.                                                                    | Move the glowing stone so the three line up.                                                                    |
| `beats.qabasho.capture`          | Jare! Hadda ka qabso hal dhagax oo uu kan kale leeyahay.                                                               | Jare! Now capture one of the other player's stones.                                                             |
| `beats.qabasho.captureNudge`     | Taabo dhagax uu kan kale leeyahay.                                                                                     | Tap a stone that belongs to the other player.                                                                   |
| `beats.qabasho.done`             | Dhagaxaasi ciyaarta wuu ka baxay. Jare kasta oo cusub waa hal qabasho.                                                 | That stone is out of the game. Every new jare is one capture.                                                   |
| `beats.guul.title`               | Fur oo xir                                                                                                             | Open and close                                                                                                  |
| `beats.guul.open`                | Jare taagan mar labaad waxba ma qabto. Fur: dhaqaaji dhagaxa dhalaalaya.                                               | A standing jare captures nothing a second time. Open it: move the glowing stone.                                |
| `beats.guul.openNudge`           | Taabo dhagaxa dhalaalaya, kadibna barta dhalaalaysa.                                                                   | Tap the glowing stone, then the glowing point.                                                                  |
| `beats.guul.close`               | Hadda xir: dhagaxa ku celi booskiisii.                                                                                 | Now close it: put the stone back where it was.                                                                  |
| `beats.guul.closeNudge`          | Dhagaxa ku celi barta dhalaalaysa.                                                                                     | Put the stone back on the glowing point.                                                                        |
| `beats.guul.capture`             | Jare cusub! Mar kale qabso.                                                                                            | A new jare! Capture again.                                                                                      |
| `beats.guul.captureNudge`        | Taabo dhagax uu kan kale leeyahay.                                                                                     | Tap a stone that belongs to the other player.                                                                   |
| `beats.guul.done`                | Waad guuleysatay! Kan kale wuxuu ka haray wax ka yar 3 dhagax. Sidaas ayaa ciyaarta lagu badiyaa.                      | You won! The other player has fewer than 3 stones left. That is how the game is won.                            |
| `beats.ciyaar.title`             | Ciyaartaada koowaad                                                                                                    | Your first game                                                                                                 |
| `beats.irmaan.title`             | Irmaan                                                                                                                 | Irmaan                                                                                                          |
| `beats.irmaan.close`             | Jarahaagu wuu furan yahay, laakiin kan kale ma geli karo barta bannaan. Taasi waa irmaan. Xir!                         | Your jare is open, but the other player cannot enter the empty point. That is irmaan. Close it!                 |
| `beats.irmaan.closeNudge`        | Dhagaxa ku celi barta dhalaalaysa.                                                                                     | Put the stone back on the glowing point.                                                                        |
| `beats.irmaan.capture`           | Jare cusub! Qabso.                                                                                                     | A new jare! Capture.                                                                                            |
| `beats.irmaan.captureNudge`      | Taabo dhagax uu kan kale leeyahay.                                                                                     | Tap a stone that belongs to the other player.                                                                   |
| `beats.irmaan.done`              | Irmaan waa jare aad furi karto oo aad xiri karto, kan kalena uusan joojin karin.                                       | Irmaan is a jare you can open and close and the other player cannot stop.                                       |
| `beats.xannibaad.title`          | Xannibaad                                                                                                              | Blocked player                                                                                                  |
| `beats.xannibaad.makeSpace`      | Kan kale wuu xanniban yahay: dhaqaaq ma laha. Xannibaad guul ma aha. Meel u bannay!                                    | The other player is blocked: they have no move. Blocking is not a win. Make space for them!                     |
| `beats.xannibaad.makeSpaceNudge` | Dhaqaaji dhagax si kan kale meel uu u dhaqaaqo u helo.                                                                 | Move a stone so the other player gets somewhere to move.                                                        |
| `beats.xannibaad.done`           | Ciyaartu way sii socotaa. Xannibaad keliya laguma guuleysto.                                                           | The game goes on. Blocking alone never wins.                                                                    |
| `game.place`                     | Dhig dhagax. Isku day inaad saddex isku toosiso.                                                                       | Place a stone. Try to line up three.                                                                            |
| `game.move`                      | Dhaqaaji dhagax. Jare cusub wuxuu ku siinayaa qabasho.                                                                 | Move a stone. A new jare gives you a capture.                                                                   |
| `game.remove`                    | Looxu waa buuxsamay. Ka saar hal dhagax oo uu kan kale leeyahay.                                                       | The board is full. Remove one of the other player's stones.                                                     |
| `game.capture`                   | Jare! Ka qabso hal dhagax.                                                                                             | Jare! Capture one stone.                                                                                        |
| `game.jareChance`                | Jare ayaad samayn kartaa!                                                                                              | You can make a jare!                                                                                            |
| `game.threat`                    | Digniin: kan kale jare ayuu ku dhow yahay. Ka hortag!                                                                  | Warning: the other player is close to a jare. Stop them!                                                        |
| `game.openClose`                 | Jarahaaga fur, kadibna xir si aad mar kale u qabsato.                                                                  | Open your jare, then close it to capture again.                                                                 |
| `game.makeSpace`                 | Kan kale wuu xanniban yahay. Meel u bannay.                                                                            | The other player is blocked. Make space for them.                                                               |
| `game.blocked`                   | Waad xanniban tahay. Kan kale ayaa meel kuu bannaynaya.                                                                | You are blocked. The other player is making space for you.                                                      |
| `game.opponentRemoved`           | Kan kale hal dhagax ayuu kaa saaray.                                                                                   | The other player removed one of your stones.                                                                    |
| `game.opponentCaptured`          | Kan kale jare ayuu sameeyay, dhagax ayuuna kaa qabsaday.                                                               | The other player made a jare and captured one of your stones.                                                   |
| `game.movementBegins`            | Dhaqdhaqaaqii waa bilowday.                                                                                            | Movement has begun.                                                                                             |
| `game.won`                       | Waad guuleysatay! Hadda waad taqaan Shaxda.                                                                            | You won! Now you know Shaxda.                                                                                   |
| `game.lost`                      | Markan waa lagaa badiyay. Waa caadi. Mar kale isku day!                                                                | You lost this time. That is normal. Try again!                                                                  |
| `game.draw`                      | Ciyaartu waa barbaro.                                                                                                  | The game is a draw.                                                                                             |
| `game.playComputer`              | La ciyaar kombiyuutarka                                                                                                | Play the computer (button)                                                                                      |
| `game.moreRules`                 | Xeerar dheeraad ah                                                                                                     | More rules (button)                                                                                             |

The tutorial also reuses these existing strings without change:
`messages.so.localGame.invalid.*` (the reason shown after a tap the rules
forbid) and the board's spoken announcements.

## 12. Walkthrough on the iOS Simulator

Done on 2026-12-08 on `shaxda-learn` (iPhone 17, iOS 26.5, 402 × 874 pt),
dev-client build, Metro serving this branch, light mode.

### How it was measured

I played the flow as a new player through the desktop app's simulator tool:
read the coach line on a screenshot, then tap. The app logged a timestamp
when each lesson started, finished and was left, and at every action of the
first game; the logging was removed before the last commit. Each of my taps
costs a tool round trip of a few seconds, which stands in for a person's
reading and thinking time. A person who reads Somali fluently will be faster
in the lessons; one who hesitates in the game will be slower there.

The lessons were timed on a fresh run from the home card, with three
mistakes made on purpose (a tap off the line in Jare, a jump in Dhaqaaq, a
wrong stone in Qabasho) to see the help. The first game was timed in a
second run, after the training partner was retuned (below).

### Times

| Beat                  | Time     | Notes                                                   |
| --------------------- | -------- | ------------------------------------------------------- |
| 1 Dhig                | 0:24     |                                                         |
| 2 Jare                | 0:39     | one tap off the line, on purpose                        |
| 3 Looxa buuxa         | 0:26     |                                                         |
| 4 Dhaqaaq             | 0:28     | one refused jump, on purpose                            |
| 5 Qabasho             | 0:29     | one wrong stone, on purpose; the mark appeared after it |
| 6 Fur oo xir, guul    | 0:40     |                                                         |
| **Six lessons**       | **3:07** | from the first coach line to leaving lesson 6           |
| 7 Ciyaartaada koowaad | 5:03     | 52 actions by both seats; won 11 stones to 2            |
| **Total**             | **8:09** | inside the 5–10 minute goal                             |

The first game by phase: placement 2:08 (24 stones), the two removals 0:12,
movement and captures 2:43 (9 captures, the last one ends the game).

### The first attempt at the first game

The first timed game was against the first version of the training partner.
After 46 actions and 5:34 I was behind 6 stones to 9 and losing, playing
the way the lessons teach. I stopped it there. That is what led to the
retune in §5 and to the coach no longer announcing threats the player
cannot stop. The 5:03 game above is the next full game, from an empty
board, against the partner as it now is.

### What was checked

| Check                                                                                | Result                                                                 |
| ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------- |
| First launch shows the offer card above the play modes                               | Yes (fresh install)                                                    |
| Leaving in the middle of the lessons and reloading the app                           | The card says "Sii wad casharka" and reopens the first lesson not done |
| A lesson fits one screen on an iPhone 17                                             | Yes, after a fix (below)                                               |
| The board stays still when a nudge or a longer coach line appears                    | Yes, after a fix (below)                                               |
| Every point pulsing on the first step reads as "tap anywhere"                        | Yes                                                                    |
| A tap the lesson does not want                                                       | Light tick, a nudge under the coach line, the ring turns urgent        |
| A tap the rules forbid                                                               | The board shakes and the game's own reason shows                       |
| First game: the coach marks a jare chance, a full board, the removal, a capture      | Yes                                                                    |
| First game: hint button marks one move                                               | Yes                                                                    |
| Winning ends the guide: result line, "La ciyaar kombiyuutarka", "Xeerar dheeraad ah" | Yes; after a reload the home screen no longer shows the offer card     |
| Leaving a first game after one move and coming back                                  | The same position reopens                                              |

### Fixed because of the walkthrough

- The lesson was taller than the screen and the board jumped when the coach
  text changed length. The coach bubble and the footer now keep a fixed
  height and the board is sized from what is left (`c56c6c8`).
- A finished lesson still showed the opponent as the seat to move.
- The training partner was too strong (`a9f4889`, §5).
- The coach warned about jares the player could not stop, and the hint could
  point somewhere else than the coach (`76485ec`).

### Not checked on the simulator

- VoiceOver. The spoken lines are covered by the screen tests, not by ear.
- Reduce Motion, dark mode, a small phone (iPhone SE) and a tablet.
- Sound and haptics: the simulator gives neither.
- A lost or drawn first game on the device. Both are covered by the screen
  tests.
- `mobile/maestro/tutorial.yaml`: rewritten for the new flow, never run
  (Maestro is not installed on this machine).
- Android.

### Seen, not changed

- While the opponent removes or captures, the board rings the learner's
  stones in red, as it does in every local game. A new player may read that
  as "all of these are in danger". This is board behaviour, outside this
  work.
- In the Dhaqaaq lesson every stone that can move has the board's green
  ring, and the lesson's own stone has the blue pulse on top. It reads well
  enough, but two ring colours on one board is one too many; the redesign
  should pick one.
- A lesson opened by itself from `/learn` has no progress bar, so its board
  sits about 50 pt higher than in the guided run.

### Screenshots

iPhone 17, light mode. The grey gear at the top right is the dev client's
menu button and is not part of the app.

|                                                                                                       |                                                                                                   |                                                                                                    |
| ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| ![Home card](learn-onboarding/01-home-card.jpg) The offer on first launch                             | ![Dhig](learn-onboarding/02-dhig-first-step.jpg) Lesson 1: every point pulses                     | ![Jare](learn-onboarding/03-jare-complete-the-line.jpg) Lesson 2: complete the line                |
| ![Jare formed](learn-onboarding/04-jare-formed.jpg) The jare is drawn                                 | ![Missed tap](learn-onboarding/05-jare-missed-tap.jpg) A tap off the line: nudge and urgent ring  | ![Remove](learn-onboarding/06-buuxa-remove-one.jpg) Lesson 3: the board is full, remove one        |
| ![Move](learn-onboarding/07-dhaqaaq-where-it-can-go.jpg) Lesson 4: where the stone can go             | ![Refused](learn-onboarding/08-dhaqaaq-refused-jump.jpg) A jump is refused with the game's reason | ![Help](learn-onboarding/09-qabasho-help-after-a-miss.jpg) Lesson 5: the mark appears after a miss |
| ![Capture](learn-onboarding/10-qabasho-capture.jpg) Capture any stone                                 | ![Open](learn-onboarding/11-fur-open-the-jare.jpg) Lesson 6: open the jare                        | ![Win](learn-onboarding/12-fur-oo-xir-win.jpg) Close it, capture, win                              |
| ![Coach](learn-onboarding/13-first-game-coach-marks-a-jare.jpg) First game: the coach marks a jare    | ![Refused](learn-onboarding/14-first-game-refused-tap.jpg) A refused tap in the game              | ![Full](learn-onboarding/17-first-game-board-full.jpg) The board is full                           |
| ![Movement](learn-onboarding/15-first-game-movement-begins.jpg) Movement begins, with a jare on offer | ![Capture](learn-onboarding/18-first-game-jare-capture.jpg) Jare: choose a stone to capture       | ![Hint](learn-onboarding/16-first-game-hint.jpg) The hint button marks one move                    |
| ![Won](learn-onboarding/19-first-game-won.jpg) The result                                             |                                                                                                   |                                                                                                    |

Screenshots 13, 14 and 16 are from the first attempt, so 16 still shows the
old "Digniin" line next to a threat the player could not stop. Screenshots
15, 17, 18 and 19 are from the timed game, which was opened by itself, so
they have no progress bar.

## 13. Later

### After the redesign

- Re-skin the tutorial in `mobile/src/features/learn/learnUi.tsx`. The coach
  bubble, the target ring, the progress bar, the seat rows and the buttons
  are all there; no lesson logic is in that file.
- The dhaqaaq lesson calls the legal-move marks "dhibcaha" (the dots). If the
  new board draws them differently, change `beats.dhaqaaq.first`.
- Give the coach a face, and show a hand that performs the tap or the drag on
  the first move lesson.
- Add a short celebration at the end of each beat and a larger one at the
  first win. Skia is already in the app, so this needs no new package.
- Consider opening the guide by itself on first launch instead of the home
  card. That changes the home route and every end-to-end flow that starts on
  the home screen, so it is left for the integrator.

### With a new dependency (none was added)

- Recorded Somali voice lines for the coach would help players who read
  slowly. `react-native-audio-api` can already play them; what is missing is
  the recordings, not a package.
- A Lottie or Rive player would let a designer deliver coach and celebration
  animations as files. Not needed until there is a designer's animation to
  play.

### Tuning

- The training partner's quiet share (`QUIET_SHARE` in `sparring.ts`) was
  set from simulation and one played game. Once the app has players, the share should follow the
  real win rate of first games. That needs two analytics counters (first game
  finished, first game won); X1a's event list is fixed, so they were not
  added here.
