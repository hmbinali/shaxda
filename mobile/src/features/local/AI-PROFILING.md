# Mobile AI timing

Both levels run the search used by the seeded AI arena. On mobile, each timer advances at most 128 positions and checks a 5 ms deadline between positions. React Native can dispatch input before the next timer runs. An individual engine step or garbage collection can carry a slice past the deadline, so use the **measured longest slice** to check frame impact. The provisional `adag` limits are 20,000 positions and 750 ms from the first slice, including yields. Forced moves and occasional `fudud` slips can search zero positions.

## Collect a device run

1. Use the local Expo development client on the **edtech_f07_like** Android emulator, then repeat on an **iPhone 17 Pro** simulator. From `mobile/`, start `npx expo start --dev-client --port 8081 --localhost`. For Android, reverse port 8081 with `adb reverse tcp:8081 tcp:8081`. Open the client on each target. Record target, OS, refresh rate, build revision and the node, time and slice limits alongside the sample.
2. Open the React Native DevTools Console for that client (press `j` in the Expo terminal). Filter for `[ai]`. Keep Hermes running on the device and keep breakpoints and the CPU profiler off during timing samples. The game needs no backend. Use the same console setup on both targets.
3. From **Ciyaar**, open the computer game. Play a warm-up, then record moves at **fudud** and **adag** in placement, initial removal, movement and capture. Keep phase and level with each sample. Collect several games and record how many moves each phase contributed.
4. Before a human tap that will start a long reply, bring **Faahfaahinta ciyaarta** into view with the menu closed. Play the move and immediately tap that button. Check that the new-game control appears while the board is still waiting, and that the AI reply lands exactly once. Close the menu and repeat during other replies. Keep untouched moves for comparison. Also leave an in-progress search and start a fresh game to check cancellation.
5. Save the filtered console lines and a screen recording from each target. Each completed move emits one `[ai]` JSON row with event `move`. Join any later `menu` row using the same `move` number within that run. Compare the slowest sampled openings against the video to check the first visible frame.

| Field            | Measurement                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `level`, `phase` | Level and engine phase when the AI was asked to move.                                                                                                                                                                                                                                                                                                                                                                                 |
| `positions`      | Admitted search nodes across all depths, including unfinished depths.                                                                                                                                                                                                                                                                                                                                                                 |
| `wallMs`         | From scheduling the move through the final search step, including timer waits.                                                                                                                                                                                                                                                                                                                                                        |
| `longestSliceMs` | Longest continuous JS search callback, including setup on the first iterator advance and unwind on the last.                                                                                                                                                                                                                                                                                                                          |
| `busyMs`         | Sum of all search callbacks. `wallMs` minus `busyMs` is time yielded to input, rendering and timer waits.                                                                                                                                                                                                                                                                                                                             |
| `slices`         | Number of search callbacks.                                                                                                                                                                                                                                                                                                                                                                                                           |
| `queuedMs`       | From scheduling the move to the start of the first search callback. The 750 ms deadline starts after it.                                                                                                                                                                                                                                                                                                                              |
| `menuResponseMs` | Slowest sampled native tap release to the menu's first RN layout callback, in milliseconds. This includes time queued before JS handles the tap. The installed RN version reports native touch timestamps and `performance.now()` in uptime milliseconds on both targets. A null means there was no measured opening when the move finished. A tap released during the move whose layout arrives later emits a correlated `menu` row. |

## Choose the shipped budget

Start with the trial limits. Summarize median, 95th percentile and worst wall time, longest slice and menu response by phase and device. Keep the number of actual menu samples. Use the device frame interval as a reference when inspecting long slices. Repeat on a physical low-end Android phone before choosing the shipped settings, as required by [AI1 §7](../../../../docs/specs/ai-opponent.md#7-open-items).

If menu openings lag or animations skip, reduce slice work and measure again. If moves regularly reach 750 ms before 20,000 positions, compare smaller node budgets near the throughput the low-end phone sustains. Change one limit per run. Compare each candidate against the 20,000-position baseline and reference opponents over the same seeds and alternating seats, for example `pnpm --filter @shaxda/ai arena --pair adag:12000,adag:20000 --games 100 --seed 1`. The arena compares fixed node budgets; the phone trace shows how many positions a time-capped move actually searched. Repeat close results on more seeds and check the candidate in games with beginners at `fudud` and strong players at `adag`. Record the chosen limits, latency, strength results and player feedback together. The founder approved both Somali level names in Q4.

## Development host

The follow-up run on Node 24.20.0 used `scheduleComputerMove`, `adag` and seed 42 while workspace checks were running. A zero-delay timer queued after scheduling each move tested whether other work ran before the reply. All three multi-slice searches serviced it. The capture finished in a single slice. Times below are rounded to tenths of a millisecond.

| Shared fixture                   | Positions | Wall time (ms) | Longest slice (ms) | Timer ran before reply |
| -------------------------------- | --------: | -------------: | -----------------: | ---------------------- |
| `gameFixtures.midPlacement`      |       985 |          756.2 |              138.6 | Yes                    |
| `gameFixtures.initialRemoval`    |       626 |          780.1 |               87.1 | Yes                    |
| `learningFixtures.legalMovement` |     2,820 |          759.1 |               31.4 | Yes                    |
| `gameFixtures.capturePending`    |         3 |            1.7 |                0.3 | No                     |

Elapsed time includes any time the OS suspended the JS thread. A second mid-placement run timed all 24 search callbacks with both `performance.now()` and Node's `process.threadCpuUsage()`. Its longest callback took 107.0 ms elapsed and used 1.7 ms of thread CPU. The largest CPU time for any callback was 3.8 ms. The mobile Jest tests separately open the game menu after one search slice at each level and observe it before the AI reply. Use the device procedure above to measure actual touch and frame latency.

An earlier run on the same Node version used seed 42 and a concurrent 1 ms timer to sample the JS event loop. It recorded timer gaps independently of search callbacks.

| Shared fixture                   | Move time | Longest timer gap | Timer samples |
| -------------------------------- | --------: | ----------------: | ------------: |
| `gameFixtures.midPlacement`      |    558 ms |             15 ms |           159 |
| `gameFixtures.initialRemoval`    |    753 ms |             12 ms |           149 |
| `learningFixtures.legalMovement` |    701 ms |             14 ms |           160 |
| `gameFixtures.capturePending`    |      1 ms |              1 ms |             1 |

The six-game node-budget comparison used `pnpm --filter @shaxda/ai arena --pair adag:20000,fudud --games 6 --seed 1`. Before and after adding scheduling, `adag` won all six games with a mean of 61 actions per game. This arena measures strength with a fixed node budget. The phone's wall cap can end a search earlier.

Device timings, low-end phone validation and player sessions remain pending.
