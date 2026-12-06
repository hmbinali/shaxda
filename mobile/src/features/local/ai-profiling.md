# Mobile AI timing

The trial `adag` settings allow 20,000 search nodes and 750 ms per decision, including time between slices. Both levels yield after at most 128 search steps or 5 ms of work, checked between nodes. A running engine operation can finish after that boundary. Closing the screen cancels the next slice.

## Development host

One run on Node 24.20.0 used seed 42 and the mobile `scheduleComputerMove` entry point. Wall time ran from scheduling to the reply callback. A concurrent 1 ms timer sampled the JS event loop during the search.

| Shared fixture                   | Move time | Longest timer gap | Timer samples |
| -------------------------------- | --------: | ----------------: | ------------: |
| `gameFixtures.midPlacement`      |    558 ms |             15 ms |           159 |
| `gameFixtures.initialRemoval`    |    753 ms |             12 ms |           149 |
| `learningFixtures.legalMovement` |    701 ms |             14 ms |           160 |
| `gameFixtures.capturePending`    |      1 ms |              1 ms |             1 |

The six-game node-budget comparison used `pnpm --filter @shaxda/ai arena --pair adag:20000,fudud --games 6 --seed 1`. Before and after adding scheduling, `adag` won all six games with a mean of 61 actions per game. This arena measures strength with a fixed node budget. The phone's wall cap can end a search earlier.

## Release measurements

On `edtech_f07_like` and a low-end Android phone, play through placement, initial removal, movement and capture at `adag`. Record the device, build, node budget and cap. Using a screen recording, measure from the accepted player action to the computer reply and from a tap on **Faahfaahinta ciyaarta** to the menu appearing while the computer thinks. Repeat at several positions and retain the slowest examples. Check the same interactions on iOS.

Choosing release budgets also needs longer seeded comparisons, beginner feedback on `fudud`, strong-player feedback on `adag` and Somali review of both level names. Device measurements and player sessions are pending.
