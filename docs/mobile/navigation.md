# Mobile navigation map

Status: frozen in M0 (2026-12-06). A change after the freeze is a contract-change commit that the integrator approves, and every lane rebases onto it.

Expo Router resolves the following files under `mobile/app/`. Web paths are relative to `https://shaxda.app`. “Reserved” marks the matching URL for an app screen that has no standalone web page today.

| Route file              | App URL                        | Owning lane                | Params                              | Matching web URL                |
| ----------------------- | ------------------------------ | -------------------------- | ----------------------------------- | ------------------------------- |
| `index.tsx`             | `/`                            | Integrator (M0 smoke game) | —                                   | `/`                             |
| `local/index.tsx`       | `/local`                       | L2                         | —                                   | `/local`                        |
| `local/ai.tsx`          | `/local/ai`                    | L2                         | —                                   | `/local/ai` (reserved)          |
| `learn/index.tsx`       | `/learn`                       | L2                         | —                                   | `/learn`                        |
| `learn/[lesson].tsx`    | `/learn/[lesson]`              | L2                         | `lesson` path segment               | `/learn/[lesson]` (reserved)    |
| `online.tsx`            | `/online`, `/online?room=CODE` | L3                         | Optional `room` query (invite code) | `/online`, `/online?room=CODE`  |
| `quickmatch.tsx`        | `/quickmatch`                  | L7                         | —                                   | `/quickmatch` (reserved)        |
| `history.tsx`           | `/history`                     | L6                         | —                                   | `/history`                      |
| `match/[id]/index.tsx`  | `/match/[id]`                  | L6                         | `id` path segment (match ID)        | `/match/[id]`                   |
| `match/[id]/replay.tsx` | `/match/[id]/replay`           | L6                         | `id` path segment (match ID)        | `/match/[id]/replay` (reserved) |
| `leaderboard.tsx`       | `/leaderboard`                 | L6                         | —                                   | `/leaderboard` (reserved)       |
| `u/[username].tsx`      | `/u/[username]`                | L6                         | `username` path segment             | `/u/[username]`                 |
| `login.tsx`             | `/login`                       | L4                         | —                                   | `/login`                        |
| `register.tsx`          | `/register`                    | L4                         | —                                   | `/register`                     |
| `account/index.tsx`     | `/account`                     | L4                         | —                                   | `/account`                      |
| `account/avatar.tsx`    | `/account/avatar`              | L4                         | —                                   | `/account/avatar` (reserved)    |
| `account/delete.tsx`    | `/account/delete`              | L4                         | —                                   | `/account/delete`               |
| `+not-found.tsx`        | Any unmatched URL              | Integrator                 | —                                   | Same unmatched URL (404)        |

L8 wires up the universal links for `/online?room=CODE`, `/match/[id]`, and `/u/[username]`. Each link keeps its web path and query when it opens the app.

An invalid room query opens the plain `/online` lobby. An invalid lesson, match ID, or username opens the not-found screen.

The integrator owns `mobile/app/_layout.tsx` and the shared screen titles in `mobile/src/navigation/titles.ts`. Each lane fills in its route files and requests header or title changes from the integrator.
