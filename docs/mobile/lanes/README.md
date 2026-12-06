# Mobile lane briefs

Work in one worktree per lane. A lane can start against a contract only when the [mobile contract registry](../README.md#frozen-contracts) lists it as frozen. Use the [lane table](../fable-5.2-mobile-prompt.md#parallel-lanes-after-m0-one-worktree-and-one-session-each) for feature ownership and the [navigation map](../navigation.md#mobile-navigation-map) for exact route files.

| Lane | Name                   | Brief       | Owned paths summary                                                                                                                   | Merge order |
| ---- | ---------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| L1   | Board & feel           | [L1](L1.md) | `mobile/src/board/**`, `mobile/src/feel/**`, app audio/haptic assets. No routes.                                                      | 3           |
| L2   | Local, AI & tutorial   | [L2](L2.md) | `packages/ai/**`, local and learn features, the four local and learn route files.                                                     | 4           |
| L3   | Online play            | [L3](L3.md) | Online feature, `mobile/src/net/**`, `mobile/app/online.tsx`.                                                                         | 4           |
| L4   | Identity & accounts    | [L4](L4.md) | Web server auth and web auth routes, mobile auth and account features, login, register and three account routes, reserved migrations. | 2           |
| L5   | Mobile API v1 (server) | [L5](L5.md) | `web/src/routes/api/v1/**`, new read queries and jobs in `packages/db`, reserved migrations.                                          | 2           |
| L6   | Records screens        | [L6](L6.md) | Records feature and history, match detail, replay, leaderboard and public profile route files.                                        | 5           |
| L7   | Quick match (K1)       | [L7](L7.md) | K1 parts of `worker/src/**`, quick-match feature, `mobile/app/quickmatch.tsx`.                                                        | 5           |
| L8   | Release & landing      | [L8](L8.md) | `mobile/app.config.*`, `eas.json`, store metadata, `/.well-known/*`, web landing/legal/deletion pages.                                | 6           |

The integrator merges contracts first, then L5/L4, L1, L2/L3, L6/L7, and finally L8. Lanes in the same group can develop in parallel. L6 can start with frozen fixtures. The integrator owns the lockfile, root `package.json`, `AGENTS.md`, `packages/shared/src/index.ts`, the root app layout, shared screen titles, and the routes marked Integrator. [Integrator duties](../fable-5.2-mobile-prompt.md#integrator-duties-you-after-the-lanes-start)

Import the board as `@/board`; `@/` maps to `mobile/src/` in TypeScript, Jest and Metro. Metro reads that mapping only at start, so restart it with `npx expo start --dev-client --port 8081 --localhost --clear` after any `tsconfig.json` change.
