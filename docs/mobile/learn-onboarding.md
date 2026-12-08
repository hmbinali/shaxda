# Learn onboarding (mobile)

Status: built on branch `claude/learn-onboarding-fd154a` (2026-12-08). The
plan below was written before the build and then kept up to date. The
simulator walkthrough in §12 is **not done yet**; see that section.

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

- **Opponent: the training partner.** 70% of its actions are a random legal
  action (`playableActions`) and 30% come from `fudud` (`chooseAction` in
  `packages/ai`). The screen names it "Tababare", not "fudud". The share was
  set by simulation, 300 games per row, against a learner who plays the
  coach's hint part of the time and a random legal action otherwise:

  | Random share | Learner follows the hint 1 time in 4 | 1 time in 2  |
  | ------------ | ------------------------------------ | ------------ |
  | 50%          | wins 26%                             | wins 76%     |
  | 60%          | wins 40%                             | wins 84%     |
  | **70%**      | **wins 53%**                         | **wins 89%** |

  Plain `fudud` is too hard for a first game: a player who takes a jare when
  one is on offer and otherwise plays at random wins 3 games in 30 against
  it. A first game against the training partner takes about 80 actions by
  both seats together (90th percentile: about 110).

- **Coach line.** One line above the board, chosen from the position:
  1. the player must capture or remove: say so;
  2. the player can make a jare now: say so, and mark the move the first two
     times;
  3. the opponent can make a jare next turn: warn;
  4. the player has a standing jare: remind them to open and close it;
  5. otherwise the plain instruction for the phase.
- **Hint button ("Tilmaan").** Marks one good action, chosen by a depth-2
  search from `packages/ai` (`findBestAction`). It is always available and
  never plays the move for the player.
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

**Not done.** A simulator was created for this work (`shaxda-learn`, iPhone
17, iOS 26.5), but the desktop app asked the founder for access to it twice
and got no answer, so nothing was run on it. There are no measured times and
no screenshots yet. The simulator was never booted.

What stands in for it until then:

| Check                                                                                    | Result                                          |
| ---------------------------------------------------------------------------------------- | ----------------------------------------------- |
| The app bundles for iOS with the new code (Metro, dev client)                            | Yes: 2,551 modules                              |
| The whole guided run, tap by tap, in a jest-expo screen test                             | Passes (`learn.test.tsx`)                       |
| Every path through every lesson is legal in the engine and reaches the end               | Passes (`curriculum.test.ts`)                   |
| Whole first games played without the screen, coach line and hint checked at every action | Passes (`firstGame.fuzz.test.ts`)               |
| First-game length                                                                        | About 80 actions by both seats (simulation, §5) |

The time budget in §4 is therefore an estimate, not a measurement. The
lessons need 24 to 30 taps and 6 opponent pauses of 0.7 s; the first game
needs about 40 taps by the learner.

To finish this section, on a simulator with the dev client:

1. Clear the app's data, open the app, and start from the home card.
2. Time each beat from its first coach line to the tap on "Xiga", and the
   first game from its first placement to the result.
3. Save one screenshot per beat, plus the home card, a missed tap, the hint,
   and the result, under `docs/mobile/learn-onboarding/`.
4. Check that a lesson fits one screen without scrolling, that 24 pulsing
   rings on the first step read as "tap anywhere", and that the coach line
   never jumps the board when it changes length.
5. Run `mobile/maestro/tutorial.yaml` (rewritten for the new flow, not yet
   run).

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

- The training partner's random share (`RANDOM_SHARE` in `sparring.ts`) was
  set from simulation. Once the app has players, the share should follow the
  real win rate of first games. That needs two analytics counters (first game
  finished, first game won); X1a's event list is fixed, so they were not
  added here.
