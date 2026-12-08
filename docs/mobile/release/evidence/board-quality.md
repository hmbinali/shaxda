# Board quality evidence: accessibility, frame times, AI speed

Status: partial. Recorded 2026-12-08 on branch `claude/board-quality-4055eb`.
It answers the board items of `docs/mobile/lanes/L1.md` "Done when" (file
lines 31–35, chiefly 34 accessibility and 35 profiling) and
`docs/mobile/lanes/L2.md` line 33 (`adag` time slicing and input response).
The lane docs themselves are not edited.

**Read every number below as a proxy.** All of them come from a dev build
(Metro, `__DEV__`, no minification) on an iOS simulator running on a heavily
loaded host. None come from a physical phone, a release build or ProMotion
hardware. The Android emulator never finished booting, so there are no Android
numbers at all.

## 1. Setup

| Item    | Value                                                                                                                                                                                                                     |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Host    | Apple M1, 8 cores, 16 GB RAM. Load average 50–130 during the runs, swap almost full (18.4 of 19.4 GB). Other sessions were running native builds at the same time.                                                        |
| iOS     | Simulator `shaxda-board` (a clone of iPhone 17 Pro, model iPhone18,1), iOS 26.5. The simulator draws at **60 Hz**, so it cannot show ProMotion 120 Hz behaviour.                                                          |
| Android | `edtech_f07_like` (API 37.1 arm64, 720×1600, 320 dpi, 4 cores, 4 GB, vsync 60). **Not measured:** the boot did not finish after more than 2 h. `adb shell` hangs, and the emulator log shows `hanging thread QEMU2 CPU3`. |
| Build   | Expo SDK 58 dev client, new architecture, Hermes, Reanimated 4.7.1, react-native-worklets 0.13. Metro on port 8082.                                                                                                       |
| Input   | Simulator touch injection: a 250 ms × 3 hold before moving, which satisfies the 140 ms `activateAfterLongPress`, then 20 ms steps. The continuous drag traces a 50 pt circle twice (`touch_path`, about 150 points).      |

## 2. Method

All probes are development-only. They are guarded by `__DEV__` and removed
from release bundles. Under Jest they are no-ops. They log to Metro.

- `[feel] drag` (`mobile/src/feel/devDragProbe.ts`) samples UI-thread frames
  from lift to release.
- `[feel] action` (`mobile/src/feel/devActionProbe.ts`, new in this branch)
  samples a 600 ms window after each new `lastAction` on both threads:
  - `thread=ui`: Reanimated `requestAnimationFrame` on the UI runtime. This
    thread drives the native flight (170/240 ms), the 360 ms jare glow and the
    turn ring.
  - `thread=js`: React Native `requestAnimationFrame`. This thread re-renders
    the Skia board, and its first interval includes the commit of the new
    position.
- `[ai]` (`mobile/src/features/local/aiTiming.ts`) logs one row per
  computer move:
  - `positions`: positions searched.
  - `wallMs`: from the AI effect to the chosen action.
  - `queuedMs` (new): wait before the first slice.
  - `busyMs` (new): time spent searching.
  - `slices` (new): number of slices.
  - `longestSliceMs`: longest single slice.
  - `menuResponseMs`: tap release on the game-menu button to the menu's first
    layout callback, for a tap released during the move.

Columns:

- `frames`: frames sampled.
- `mean`: mean frame interval in ms.
- `maxGap`: largest single interval in ms.
- `dropped60`: missed 16.7 ms vsyncs.

## 3. Frame times (iOS simulator, 60 Hz, dev build)

| Scenario                                    | Thread | frames | mean  | maxGap | dropped60 |
| ------------------------------------------- | ------ | ------ | ----- | ------ | --------- |
| Continuous drag, lesson dhaqdhaqaaqa, run 1 | ui     | 90     | 21.9  | 457.9  | 44        |
| Continuous drag, same, run 2                | ui     | 97     | 19.8  | 166.8  | 21        |
| Short drag (636 ms)                         | ui     | 35     | 18.4  | 43.7   | 4         |
| Drag that forms a jare (1.5 s)              | ui     | 81     | 17.5  | 61.1   | 6         |
| Move O1→O2 that completes the lesson        | js     | 18     | 16.8  | 323.8  | 18        |
|                                             | ui     | 18     | 35.1  | 317.0  | 31        |
| Jare, first in session (tap-tap O4→O3)      | js     | 27     | 17.2  | 158.5  | 9         |
|                                             | ui     | 6      | 156.3 | 714.9  | 42        |
| Jare, second (drag; completes the lesson)   | js     | 19     | 17.0  | 309.1  | 18        |
|                                             | ui     | 29     | 17.3  | 112.1  | 6         |
| Jare by the AI, warm                        | js     | 31     | 16.7  | 103.1  | 5         |
|                                             | ui     | 35     | 17.2  | 33.3   | 1         |
| Capture M1, lesson qabasho                  | js     | 16     | 22.9  | 263.6  | 20        |
|                                             | ui     | 31     | 19.9  | 75.6   | 6         |
| AI placement, warm (typical of 6 rows)      | js     | 33     | 16.7  | 66–70  | 3         |
|                                             | ui     | 36     | 17.1  | 33.3   | 1         |

Reading:

- **Warm placements and an AI jare meet 60 fps on the UI thread.** The mean
  interval is 17.1–17.2 ms, with one 33 ms frame per window.
- **Continuous drags do not meet "no dropped drag frames" here.** Mean
  intervals are 17.5–21.9 ms and the longest stalls are 167–458 ms. The
  stalls line up with host-load spikes (load 60–130, heavy swap), so this host
  cannot separate app cost from host contention.
- **Lesson-completion actions** (move, second jare, capture) show
  260–325 ms JS stalls. Those windows include the lesson's completion text
  and layout change, not only the board.
- **The first jare in a session stalled the UI thread for 715 ms.** Later
  jares were 33–112 ms. This looks like first-use warm-up (audio buffers or
  the haptic engine), but it is not proven.

## 4. AI speed (`adag`, iOS simulator, dev build)

The budget shipped in `mobile/src/features/local/computerMove.ts` is
`{ maxNodes: 20_000, timeBudgetMs: 750 }`:

- Each slice runs at most 128 positions or 5 ms, then yields with
  `setTimeout(0)`.
- The time cap starts at the first slice, so `wallMs` adds `queuedMs` and
  input handling on top of it.
- Without a host budget, `ADAG.maxNodes` in `packages/ai` is 150,000.
- `fudud` does not search.

| Move (placement) | positions | wallMs | queuedMs | busyMs | slices | longestSlice | menuResponseMs |
| ---------------- | --------- | ------ | -------- | ------ | ------ | ------------ | -------------- |
| earlier session  | 3,852     | 807    | —        | —      | —      | 9.6          | —              |
| 1 (load peak)    | 2,061     | 2,913  | —        | 377    | 43     | 57.5         | —              |
| 1 (load peak)    | 1,634     | 1,415  | 660      | 283    | 43     | 24.0         | —              |
| 2                | 2,145     | 879    | 127      | 231    | 46     | 7.1          | —              |
| 3                | 2,281     | 857    | 103      | 234    | 46     | 10.9         | —              |
| 4                | 1,801     | 973    | 221      | 167    | 34     | 5.2          | **116.5**      |
| 5                | 2,212     | 872    | 111      | 208    | 42     | 5.8          | **61.8**       |

Reading:

- **Input stays responsive during a search.** Two menu taps released
  mid-search opened the menu in 116.5 ms and 61.8 ms, including touch queueing.
- On this host the search gets **about 1,600–3,900 positions per move**. The
  750 ms time cap ends the search long before the 20,000-node cap. The 5 ms
  time limit ends each slice, not the 128-node limit (about 40–50 positions
  per slice), and the search thread is busy about 25–35% of the time.
- Typical move time is 0.86–0.97 s. Under load peaks it reached 1.4–2.9 s:
  the scheduler queued the first slice for up to 660 ms, and one slice ran
  57 ms.
- **JS frames keep running during a search, but unevenly.** Under normal load
  the JS frame loop recorded 23 frames (mean 20.3 ms, longest gap 162 ms) over
  the 600 ms window. At load peaks it recorded only one frame in 1.6–2.3 s.
  The animations of the human's move run on the UI thread and stayed smooth
  (mean 17.1–19.3 ms).
- **Budget decision: unchanged, pending Android.** The lead asked for the
  budget to be chosen from `edtech_f07_like` measurements. There are none,
  because the emulator never booted, so the budget of 20,000 nodes and 750 ms, with 5 ms / 128-position slices stays as it is. The iOS numbers give
  no reason to move it: input answers in under 120 ms and a move takes under
  1 s. On a slower Android phone the 750 ms cap still bounds busy time, so
  expect fewer positions, not a slower reply. Raising `sliceMs` would give
  more positions per move but longer gaps between input events. Choose the
  shipped budget from Android and phone numbers, together with the seeded
  arena strength gates, as L2 line 33 asks.
- `packages/ai` test "always blocks a jare threat it can stop" ran ten
  5,000-node searches and passed alone, but timed out at vitest's 5 s default
  under load (8.1 s at load 70). It already used a fixed node budget, so
  the result does not depend on the clock. It now has an explicit 60 s
  timeout and checks exactly what it checked before.

## 5. Accessibility changes in this branch

These come on top of the existing per-point labels (`Pressable` per point with
label, hint and state), action and turn announcements, and reduced-motion
snapping.

- **Hit targets.** `hitRadius(size) = max(22, …)`, so every point has at
  least a 44 pt target. On boards narrower than about 353 pt, neighbouring
  44 pt targets overlap (minimum spacing is 12.45 viewbox units). A tap
  resolves to the nearest point, so the overlap is safe.
- **Selection is spoken.** Choosing a stone announces the point and the
  points it may move to. Cancelling announces `Doorashada waa laga noqday.`
  An applied move clears the selection silently, because the action's own
  announcement covers it. Example for O1:

  > O1, (selected-point label). Meelaha uu u dhaqaaqi karo: O2, O8.

- **Rejected taps are spoken.** `useBoardSelection` announces the existing
  reason-specific message: `illegalPoint`, `selectMovablePiece`,
  `illegalMove` or `gameOver` from `messages.so.localGame.invalid`. The
  board's `invalidNonce` path stays silent, so a screen that rejects a tap
  itself speaks its own text without a double announcement. The lesson
  screen's retry hint is an example.
- Seats without input (`interactive: false`) stay silent about selection and
  rejection.
- **New copy:** two strings in `packages/i18n/src/board-a11y.ts`, both marked
  `TODO(translation-review)`: `legalTargets` and `selectionCleared`.
- **Tests:** `mobile/src/board/accessibility.test.tsx` covers:
  - the selection announcement;
  - cancel;
  - an applied move giving one announcement;
  - a rejected tap through the selection hook;
  - a seat without input staying silent.

Not verified by hand:

- **VoiceOver:** the simulator has no VoiceOver, and the Accessibility
  Inspector permission request timed out.
- **TalkBack:** the emulator never booted.

## 6. Checks run

In `mobile/`:

- `npx tsc --noEmit`: clean.
- `npx eslint` on `src/board`, `src/feel` and `src/features/local`: clean.
- Full `npx jest`: 413 of 416 passed. Two of the failures (in
  `learn.test.tsx`) came from a double announcement that this branch
  introduced, and are fixed; see §5. The third, the 180 ms skin cross-fade in
  `skins.test.tsx`, is a race with real time under load, and this branch does
  not touch it.
- After the fix: `accessibility.test.tsx` and `BoardInput.test.tsx` pass
  18/18, and `learn.test.tsx` and `skins.test.tsx` pass 48/48. The full suite
  was not rerun after the fix.

In `packages/ai`: `vitest run src/levels.test.ts` passes 9/9; eslint and tsc
are clean.

Repo-root `pnpm lint/typecheck/test/build` were not run, because of host load.

## 7. Remaining gaps

| Gap                                                                                                                        | Launch-blocking?                    | Why                                                                                              |
| -------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------ |
| No Android numbers: frame times, `adag` move time and mid-search menu response on `edtech_f07_like` (L2 line 33 names it). | **Yes**                             | Required by L1 line 35 and L2 line 33. Rerun on a host that is not swapping.                     |
| No physical-device or release-build measurement (ProMotion 120 fps; entry-level Android 60 fps).                           | **Yes**                             | L1 line 35 sets these targets. A simulator in a dev build cannot show them.                      |
| Continuous drag drops frames on the simulator (mean 17.5–21.9 ms, stalls up to 458 ms).                                    | **Yes, until measured on a device** | Most likely host contention. Close it with a release build on a phone.                           |
| VoiceOver and TalkBack not checked by hand (selection, move, capture, turn).                                               | **Yes**                             | L1 line 34 asks for a manual screen-reader check. Labels and announcements are unit-tested only. |
| Somali review of the two new strings in `board-a11y.ts`.                                                                   | **Yes**                             | Copy rule: no unreviewed strings ship.                                                           |
| `adag` budget not chosen from Android numbers.                                                                             | **Yes**                             | Blocked on the same emulator. The current budget keeps input responsive on iOS.                  |
| First jare in a session stalls the UI thread (715 ms on the simulator).                                                    | No (watch)                          | Confirm on a device. If it reproduces, warm the jare sound and haptic at board mount.            |
| JS frames thin out during an `adag` search under load.                                                                     | No                                  | Gameplay animations run on the UI thread, and the menu still answered in 62–117 ms.              |
| `adag` reaches about 2–4k positions, not 20k, inside 750 ms.                                                               | No                                  | A strength question, not a responsiveness one. Tune with phone numbers and the seeded arena.     |
| 44 pt targets overlap on boards under about 353 pt.                                                                        | No                                  | Taps resolve to the nearest point.                                                               |
| No Somali text-to-speech voice on iOS or Android, so announcements are read with another language's voice.                 | No                                  | A platform limit, outside the app.                                                               |
