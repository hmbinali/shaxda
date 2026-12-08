# Measuring board feel

Open the dev client's React Native DevTools Console and filter for `[feel]`.
Mount a game board, hold a movable stone, drag continuously for five seconds,
then release. Repeat for a legal drop, an illegal drop and a cancelled drag.
Record the device, OS, simulator/emulator or hardware, active display refresh
rate and the complete lines. Keep hardware results separate from simulator runs.

- **Board** — `firstRenderMs` measures elapsed time from the first Board render
  to the React layout effect after committing the first positive-size Skia
  board. A board that measures its parent includes that wait. It reports once
  per mount. Use a native launch trace for the app's cold-start and first
  presented frame.
- **Drag** — one line per activated gesture. The UI worklet samples animation
  frame timestamps from activation through release or cancellation.
  `durationMs` is the elapsed gesture time. `frames` counts sampled frames and
  `meanIntervalMs` averages complete intervals (`na` below two frames).
  `maxGapMs` includes the leading and trailing partial intervals.
  `dropped60` and `dropped120` estimate missed refreshes against 16.67 and
  8.33 ms respectively. Read the column for the confirmed refresh rate.
  Complete intervals round to the nearest refresh multiple. Partial
  intervals count only unambiguous misses. Short drags supply little evidence.
- **Action** — two lines after each new accepted action (`kind` is `place`,
  `move`, `capture`, `jare` or `resign`). For 600 ms, long enough for the
  240 ms flight and the 360 ms jare glow, each thread samples animation frames:
  `thread=ui` covers the native flight, glow and turn ring, and `thread=js`
  covers the Skia re-render; its first interval includes the commit of the new
  position. The fields match the drag line. A sample also ends after 160
  frames. Neither loop runs under Jest.
- **Release gate** — collect continuous drags on a ProMotion iPhone at 120 Hz
  and an entry-level Android phone at 60 Hz. Look for zero missed refreshes
  at the active rate. Confirm actual display presentation, jare and capture
  frames in Instruments or Android Studio System Trace. Use a cold launch
  trace on mid-range hardware to time the interactive home screen.

The board probes run in development builds. A release build drops them
unless it is bundled with `EXPO_PUBLIC_FEEL_PROBES=1`, which keeps the
drag, action and first-render probes for profiling. In that build they log
at error level, the only level a release build keeps in the native log. The
drag callback runs only while dragging and the action callbacks only for
their window; each sends a single summary to the JS console. Each report
includes `maxGapAtMs`, the time from the start of the sample to the end of
its longest gap, so a stall can be placed at the lift, mid-drag or at the
commit.
