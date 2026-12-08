# Board quality evidence: accessibility, frame times, AI speed

Status: partial. Recorded 2026-12-08 on branch `claude/board-quality-4055eb`.
It answers the board items of `docs/mobile/lanes/L1.md` "Done when" (file
lines 31–35, chiefly 34 accessibility and 35 profiling) and
`docs/mobile/lanes/L2.md` line 33 (`adag` time slicing and input response).
The lane docs themselves are not edited.

**Read every number below as a proxy.** All of them come from a dev build
(Metro, `__DEV__`, no minification) on an iOS simulator running on a heavily
loaded host. None come from a physical phone, a release build or ProMotion
hardware. Neither Android emulator finished booting on this host
(`edtech_f07_like` in the first pass, `shaxda_perf` in the second), so there
are no Android numbers at all. **Android numbers need a physical device.**

## 1. Setup

| Item    | Value                                                                                                                                                                                                                                                                                                             |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Host    | Apple M1, 8 cores, 16 GB RAM. Load average 50–130 during the runs, swap almost full (18.4 of 19.4 GB). Other sessions were running native builds at the same time.                                                                                                                                                |
| iOS     | Simulator `shaxda-board` (a clone of iPhone 17 Pro, model iPhone18,1), iOS 26.5. The simulator draws at **60 Hz**, so it cannot show ProMotion 120 Hz behaviour.                                                                                                                                                  |
| Android | `edtech_f07_like` (API 37.1 arm64, 720×1600, 320 dpi, 4 cores, 4 GB, vsync 60). **Not measured:** the boot did not finish after more than 2 h. `adb shell` hangs, and the emulator log shows `hanging thread QEMU2 CPU3`. Second pass: a fresh `shaxda_perf` (section 3.2) also failed to boot within 10 minutes. |
| Build   | Expo SDK 58 dev client, new architecture, Hermes, Reanimated 4.7.1, react-native-worklets 0.13. Metro on port 8082.                                                                                                                                                                                               |
| Input   | Simulator touch injection: a 250 ms × 3 hold before moving, which satisfies the 140 ms `activateAfterLongPress`, then 20 ms steps. The continuous drag traces a 50 pt circle twice (`touch_path`, about 150 points).                                                                                              |

## 2. Method

All probes run in development builds and log to Metro. Release bundles drop
them unless `EXPO_PUBLIC_FEEL_PROBES=1` is set at bundle time (second pass),
which keeps the board probes for profiling. Under Jest they are no-ops.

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
  jares were 33–112 ms. Section 3.1 finds the cause and fixes it.

### 3.1 First jare and drag follow-up (second pass)

Every first-jare row below comes from a fresh app launch, the first move of
the session, and a tap-tap move O4→O3. The host load average was 33–51.
The 715 ms UI stall above did not reproduce in seven launches. The stall that
did reproduce was on the JS thread.

**Cause.** Temporary timing marks around the board's feedback effect placed
the cost inside `playSound("jare")`:

| Step of the jare commit           | Before fix  | After fix |
| --------------------------------- | ----------- | --------- |
| Announcement text and speech call | 2.4–4.6 ms  | 1.4 ms    |
| Move cue (`playSound("move")`)    | 6.0–19.7 ms | 7.8 ms    |
| Jare cue (`playSound("jare")`)    | 335–426 ms  | 4.7 ms    |
| Haptic call                       | 0.9 ms      | 1.8 ms    |

A new `AudioContext` from react-native-audio-api starts `suspended`. The
first `source.start()` brings up the native audio engine. The first jare
plays the move cue and then the jare cue in the same commit, and creating
the second buffer source blocked the JS thread until the engine was up. The
log showed `state=suspended` and `create=331.5 ms` for that second source.
Any first move that plays two cues has the same cost; the first jare is the
usual one.

**Fix** (`mobile/src/feel/sound.ts`). `preloadSounds()` already ran at board
mount. After decoding the cues it now calls `ctx.resume()`, but only when
sound is on. If sound is turned on later, it preloads again. The call itself
takes 0.8 ms on the JS thread, and the engine is up about 420 ms later,
long before a first move. Nothing visual changed. A zero-opacity, always
mounted jare glow canvas was also tried. It made no measurable difference
(99.7 ms with it, 110.9 ms without), so it was dropped to keep the board
unchanged.

| First jare after launch (`[feel] action`) | Thread | frames | maxGap | dropped60 |
| ----------------------------------------- | ------ | ------ | ------ | --------- |
| Before, lesson jare                       | js     | 1      | 1167.9 | n/a       |
| Before, lesson jare-soo-noqda, run 1      | js     | 6      | 518.4  | 31        |
|                                           | ui     | 35     | 48.9   | 2         |
| Before, same, run 2                       | js     | 7      | 502.1  | 31        |
| Before, same, run 3                       | js     | 10     | 441.8  | 28        |
| After, lesson jare-soo-noqda, run 1       | js     | 28     | 99.7   | 7         |
|                                           | ui     | 37     | 16.7   | 0         |
| After, same, run 2                        | js     | 27     | 110.9  | 8         |
|                                           | ui     | 37     | 16.7   | 0         |
| After, lesson jare                        | js     | 28     | 101.8  | 8         |
|                                           | ui     | 36     | 33.3   | 1         |

The remaining 100 ms is the React commit of the new position in a dev build:
62–108 ms from render to layout effect.

**Drags.** The drag path is already gesture → shared value → UI thread.
`onUpdate` in `MovementInput.tsx` only writes the `x` and `y` shared values.
JS work happens twice per drag: at activation (`scheduleOnRN` → lift →
selection state) and at release. There is no `setState` per frame. The drag
probe now logs `maxGapAtMs`, the time from activation to the end of the
longest gap:

| Drag O4→O3 after launch (UI thread) | frames | mean | maxGap | maxGapAt | dropped60 |
| ----------------------------------- | ------ | ---- | ------ | -------- | --------- |
| Hold 300 ms, then move, run 1       | 21     | 20.8 | 95.3   | 309      | 5         |
| Hold 600 ms, then move              | 44     | 16.7 | 27.4   | 27       | 0         |
| Hold 300 ms, then move, run 2       | 29     | 16.7 | 18.0   | 496      | 0         |

Two of three drags dropped no frames. The 95 ms gap started about 214 ms
after activation, as the finger began to move. That is where the lift
commit (selection highlight and targets), rendered on JS and mounted on the
UI thread, can land. The earlier 167–458 ms continuous-drag stalls came at
load 60–130 with heavy swap. No fix was made: the cause is neither clear nor
small. A device trace should show whether the lift commit's mount is
what takes the time. If it is, the fix is to move the lift highlight to a
shared value.

### 3.2 Android emulator `shaxda_perf`

A fresh AVD replaced `edtech_f07_like`, as the lead asked:

- **Profile:** mid-range phone, 1080×2400 at 420 dpi, 4 cores, 4 GB RAM,
  vsync 60, host GPU, cold boot (`-no-snapshot`), headless.
- **System image:** the only one installed, `android-37.1`
  `google_apis_playstore_ps16k` arm64. The lead asked for API 34 or 35, but
  this host has no API 34/35 image and no `sdkmanager` to fetch one. The
  AVD was written by hand, since `avdmanager` is not installed either.
- **Result:** started 10:41 at load average about 45, alongside another
  session's emulator. After 609 s `adb` still listed it `offline` and
  `sys.boot_completed` was never set. The last log line was the full-startup
  notice.
- **Stopped** with `adb emu kill` as the 10-minute rule says. The process
  exited, and no refusal came up.

**Android numbers need a physical device.** The AI budget therefore stays
unchanged.

### 3.3 Release build on `shaxda-board`: not measured

The lead asked for a release build if possible. Every attempt failed or was
stopped, so every number in this file is still from a dev build.

1. `npx expo prebuild -p ios --no-install` created the ignored `mobile/ios`
   in 16 s and changed no tracked file.
2. `expo run:ios --configuration Release --device <shaxda-board UDID>`:
   - `pod install` crashed inside CocoaPods' error reporter, because the
     shell locale is `C`. With `LANG=en_US.UTF-8` it completed (138 pods).
   - Expo then asked for a physical-device signing certificate and stopped.
3. `xcodebuild -configuration Release -sdk iphonesimulator` with code signing
   off:
   - The first run built arm64 and x86_64. At the same time other sessions
     were running Android NDK and Xcode builds, and the load average reached 280. I stopped it.
   - The second run was arm64 only with `-jobs 3`. It reached 308 compile
     steps, still in the Pods targets. After 30 minutes, at load average
     370, I stopped it.

The build can be repeated. Bundle with `EXPO_PUBLIC_FEEL_PROBES=1` so the
board probes stay in, then read them from the simulator's native log at
error level:

```sh
cd mobile && npx expo prebuild -p ios --no-install
cd ios && LANG=en_US.UTF-8 pod install
LANG=en_US.UTF-8 EXPO_PUBLIC_FEEL_PROBES=1 xcodebuild -workspace Shaxda.xcworkspace \
  -scheme Shaxda -configuration Release -sdk iphonesimulator \
  -destination "id=<simulator UDID>" ARCHS=arm64 CODE_SIGNING_ALLOWED=NO build
```

Installing the result replaces the dev client on that simulator, because
both use the bundle id `app.shaxda.play`.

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

Second pass, in `mobile/`: `npx tsc --noEmit` is clean, and so is `npx
eslint` on `src/board`, `src/feel` and `src/features/local`. `npx jest
src/feel src/board src/features/local src/features/learn` passes 140/140,
including the new `sound.test.ts` cases for the engine warm-up.

## 7. Remaining gaps

| Gap                                                                                                        | Launch-blocking?                    | Why                                                                                                                                            |
| ---------------------------------------------------------------------------------------------------------- | ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| No Android numbers: frame times, `adag` move time and mid-search menu response (L2 line 33).               | **Yes**                             | Required by L1 line 35 and L2 line 33. Two emulators failed to boot on this host (section 3.2). Measure on a physical mid-range Android phone. |
| No physical-device or release-build measurement (ProMotion 120 fps; entry-level Android 60 fps).           | **Yes**                             | L1 line 35 sets these targets. The Release build did not finish on this host (section 3.3); the steps and the probe flag are ready.            |
| Continuous drag drops frames on the simulator (mean 17.5–21.9 ms, stalls up to 458 ms).                    | **Yes, until measured on a device** | No per-frame JS work in the drag path. One gap of three samples lines up with the lift commit (section 3.1). Close it with a device trace.     |
| VoiceOver and TalkBack not checked by hand (selection, move, capture, turn).                               | **Yes**                             | L1 line 34 asks for a manual screen-reader check. Labels and announcements are unit-tested only.                                               |
| Somali review of the two new strings in `board-a11y.ts`.                                                   | **Yes**                             | Copy rule: no unreviewed strings ship.                                                                                                         |
| `adag` budget not chosen from Android numbers.                                                             | **Yes**                             | Needs a physical Android phone (section 3.2). The current budget keeps input responsive on iOS.                                                |
| First jare in a session stalled the JS thread for 442–1168 ms.                                             | No (fixed)                          | The audio engine now starts at board mount (section 3.1). The first jare is at 100–111 ms, the same as a later commit.                         |
| JS frames thin out during an `adag` search under load.                                                     | No                                  | Gameplay animations run on the UI thread, and the menu still answered in 62–117 ms.                                                            |
| `adag` reaches about 2–4k positions, not 20k, inside 750 ms.                                               | No                                  | A strength question, not a responsiveness one. Tune with phone numbers and the seeded arena.                                                   |
| 44 pt targets overlap on boards under about 353 pt.                                                        | No                                  | Taps resolve to the nearest point.                                                                                                             |
| No Somali text-to-speech voice on iOS or Android, so announcements are read with another language's voice. | No                                  | A platform limit, outside the app.                                                                                                             |
