# Shaxda Mobile App

The mobile phase moves Shaxda from a website to one native app for iOS and
Android. This file is the phase's source of truth for architecture, the
frozen lane contracts, and the M0 status. The founder's decisions are in
[`fable-5.2-mobile-prompt.md`](fable-5.2-mobile-prompt.md) ("Founder
decisions", 2026-12-06); the parts that change repo rules are also in
`AGENTS.md` and `docs/shaxda_prd.md` §7 and §27.

## Decisions in force

| #   | Decision                                                                                                                                                                                                                     |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Mobile is the product: one Expo / React Native app for iOS and Android.                                                                                                                                                      |
| 2   | Expo (latest stable SDK), React Native, TypeScript, Expo Router, Skia for the board, Reanimated and Gesture Handler, `expo-haptics`, a low-latency audio library (chosen in M0). Dev-client builds, not Expo Go.             |
| 3   | The website becomes a landing page once the app is in both stores. `/learn` and `/local` stay on the web permanently. The web Worker stays the API backend.                                                                  |
| 4   | Sign-in with Google and Apple on both platforms. No email or password. Native ID tokens go to Better Auth in the web Worker; the game Worker stays auth-free and verifies identity tickets only.                             |
| 5   | Scope: V2 plus the AI opponent (AI1) and an interactive tutorial. G1 progression is a separate spec, built milestone by milestone as each is activated.                                                                      |
| 6   | Look: the Alwaax design in [`docs/design/rebrand/`](../design/rebrand/README.md). Light only. Tabs: Ciyaar, Darajo, Adiga. Heerka 1 is the live web board.                                                                   |
| 7   | Parallel lanes use one git worktree each, with exclusive paths and an integrator who merges to `main` in order. No push unless the founder asks.                                                                             |
| 8   | Implementation: Codex builds wherever it can; Claude Opus takes what Codex cannot do properly and reviews visual work (founder, 2026-12-06). Each Codex task is one slice with exact tests, reviewed before it is committed. |

## Architecture

```txt
mobile/                      Expo app (@shaxda/mobile), Expo Router
  app/                       routes only; every route file is stubbed in M0
  src/board/                 Skia board behind the frozen board API (L1)
  src/feel/                  haptics, sound, motion vocabulary (L1)
  src/theme/                 design tokens from the Alwaax design (M0)
  src/features/<feature>/    one folder per lane feature
  src/net/                   HTTP and WebSocket clients (L3)
  src/auth/                  native sign-in and session storage (L4)
  maestro/                   end-to-end flows

packages/game-engine         rules; imported by the app as is
packages/ai                  on-device AI (AI1)
packages/shared              Zod schemas, protocol, fixtures; Mobile API v1 in src/api/
packages/i18n                Somali copy for web and app
web/                         SvelteKit: landing, /learn, /local, legal, and the API backend
worker/                      game Worker and Durable Objects (unchanged rules)
```

- **One rules implementation.** The app runs `@shaxda/game-engine` for local
  play, AI and previews. Online play stays server-authoritative.
- **Every payload is validated with Zod on both ends.** The app reads the
  web Worker through the Mobile JSON API v1 (`/api/v1/*`) and the game
  Worker through the existing WebSocket protocol.
- **Local first.** The dev client talks to local `wrangler dev` (game
  Worker on `127.0.0.1:8787`) and the local web Worker. The iOS Simulator
  reaches `localhost`; Android uses `adb reverse`.

## Web code: port or reuse

Pure TypeScript modules are imported or moved into a package; Svelte
components are rebuilt in React Native.

| Web module                                                                     | In the app                                                                          |
| ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------- |
| `packages/game-engine`, `packages/ai`, `packages/shared`                       | Reused as is.                                                                       |
| `packages/i18n`                                                                | Reused; new app copy is added there and flagged for the Q4 review.                  |
| `web/src/lib/board/layout.ts`, `view-model.ts`                                 | Logic reused by the Skia board (L1); move to a package if both sides need it.       |
| `web/src/lib/game/interaction.ts`, `seating.ts`, `announce.ts`, `status.ts`    | Logic reused (L1, L2); moved to a shared package when the app first imports it.     |
| `web/src/lib/game/localGameStorage.ts`                                         | Ported: the app stores the saved game on the device (L2).                           |
| `web/src/lib/online/onlineGameClient.ts`, `inferAction.ts`, `guestIdentity.ts` | Logic reused; the transport is ported to React Native WebSocket (L3).               |
| `web/src/lib/history/*`, `web/src/lib/rated-play/label.ts`                     | Formatting reused by the records screens (L6).                                      |
| `web/src/lib/audio/sound.ts`                                                   | Ported to the native audio library (L1).                                            |
| `web/src/lib/components/**` (Svelte)                                           | Rebuilt in React Native against the Alwaax design.                                  |
| `web/src/lib/server/**`, `web/src/routes/api/**`                               | Stay in the web Worker. New app endpoints live under `web/src/routes/api/v1/` (L5). |
| `web/src/lib/pwa`, `web/src/lib/site`                                          | Web only.                                                                           |

A module moves to a package in its own commit, with the web switched to the
package in the same commit, so web and app never carry two copies.

## M0 status

| Step | What                                                                                               | Status |
| ---- | -------------------------------------------------------------------------------------------------- | ------ |
| 1    | Survey and this file                                                                               | Done   |
| 2    | Docs commit: `AGENTS.md`, PRD §7 and §27                                                           | Done   |
| 3    | Scaffold `mobile/` (Expo Router, Metro for pnpm, jest-expo, Maestro)                               | Done   |
| 4    | Dev client on the iOS Simulator and the Android emulator, against local Workers                    | Done   |
| 5    | Design tokens and the haptic and sound stubs                                                       | Done   |
| 6    | Frozen contracts: board API, Mobile API v1, auth flow, Turnstile, routes, migrations, dependencies | Done   |
| 7    | Lane briefs in `docs/mobile/lanes/`                                                                | Done   |

**Exit gate.** `pnpm check` is green; the dev client runs on iOS and
Android with a playable tap-only local game; the contracts below are frozen;
every lane has a brief.

## Frozen contracts

Frozen on 2026-12-06 at the end of M0. A lane builds only against a
contract listed here as frozen. A change after the freeze is a
contract-change commit (`feat(contracts): ...`) that the integrator
approves, and every active lane rebases onto it. The board API also takes
additive optional props from L1, as `board-api.md` says.

| Contract          | Document                            | Status |
| ----------------- | ----------------------------------- | ------ |
| Board component   | [`board-api.md`](board-api.md)      | Frozen |
| Mobile API v1     | [`api-v1.md`](api-v1.md)            | Frozen |
| Auth flow         | [`auth-flow.md`](auth-flow.md) §1–4 | Frozen |
| Turnstile         | [`auth-flow.md`](auth-flow.md) §5   | Frozen |
| Navigation map    | [`navigation.md`](navigation.md)    | Frozen |
| Migration numbers | Below                               | Frozen |
| Dependencies      | Below                               | Frozen |

### Migration numbers

D1 migrations live in `packages/db/migrations/`; `0005` is the last one on
`main`. Each lane uses only its own numbers. An unused number stays unused,
and a lane that needs more asks the integrator.

| Numbers       | Owner      | Use                                                    |
| ------------- | ---------- | ------------------------------------------------------ |
| `0006`–`0009` | L5         | H4 derivation and backfill, R3, R4 and R5 read support |
| `0010`–`0011` | L4         | Apple provider or account changes, if any are needed   |
| `0012`        | G1a        | The one G1 migration (`g1-progression.md`)             |
| `0013`        | UGC        | UGC reports and blocks (`release/ugc-safety.md`)       |
| `0014`        | Integrator | Session and sign-in state purge index                  |

Durable Object migration tag `v3` belongs to L7 (`MatchmakingQueue`, K1 §6).
K1 needs no D1 migration.

### Dependencies

Installed in M0, so lanes rarely touch the lockfile. A lane that needs
another package asks the integrator. Versions follow `npx expo install`.

| Lane | Packages                                                                                                                                    |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| L1   | Already present: Skia, Reanimated, Worklets, Gesture Handler, `expo-haptics`, `react-native-audio-api`. Adds `expo-asset`.                  |
| L2   | `@react-native-async-storage/async-storage` (saved local game)                                                                              |
| L3   | `react-native-webview` (Turnstile), `expo-clipboard` (room code). Sharing uses React Native's built-in `Share`.                             |
| L4   | `@react-native-google-signin/google-signin`, `expo-apple-authentication`, `expo-web-browser`, `expo-crypto`; `expo-secure-store` is present |
| L6   | `expo-image` (avatars)                                                                                                                      |
| L7   | None beyond L3                                                                                                                              |
| L8   | None in M0                                                                                                                                  |

## Founder answers

Asked and answered on 2026-12-06.

| Question                                                 | Answer                                                                                                                                                                                                 |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Apple Developer Program and Google Play Console accounts | Both exist, as individual developer accounts in the founder's name. See the store notes in [`sign-in-setup.md`](sign-in-setup.md).                                                                     |
| App display name                                         | "Shaxda".                                                                                                                                                                                              |
| Bundle id / application id                               | `app.shaxda.play`, the reverse of the founder's `shaxda.app` domain. Permanent once published.                                                                                                         |
| Expo/EAS account                                         | The founder created the EAS project `30630245-abe2-4427-870f-edeef2fb1dc2`; its id is in `mobile/app.config.ts`. Cloud builds stay off in M0.                                                          |
| Google OAuth client ids, Apple Services ID and key       | Received; see "Values received" in [`sign-in-setup.md`](sign-in-setup.md). The Play-key Android client follows the first Play upload. The founder sets the Apple secret; L4 tests against local mocks. |
| Store listing language                                   | Somali where the store allows it, English as the fallback. L8 researches what each store supports.                                                                                                     |
| Notice for existing web accounts and PWA users           | None: there are no users yet.                                                                                                                                                                          |
