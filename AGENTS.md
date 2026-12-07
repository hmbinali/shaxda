# AGENTS.md — Shaxda

> Shared instructions for every AI agent working in this repo: Codex, Claude Code, and any other coding agent.
> Claude Code reads this through `CLAUDE.md`; Codex reads `AGENTS.md` directly.
> Read this fully before making the first change.

## What We Are Building

Shaxda — a free, installable web version of the traditional Somali board game.

V1.0 shipped with:

- one website for marketing, rules, learning, and the game;
- local offline 2-player mode;
- guest live online 2-player invite games;
- guest display names only;
- Somali-only user-facing content and UI;
- PWA installability.

V1.0 does **not** include:

- accounts;
- Google login;
- logged-in games;
- permanent usernames;
- match history;
- leaderboard;
- replay viewer;
- English UI/content or a language toggle;
- AI opponent;
- real 3D;
- ads;
- sponsors;
- sponsor placeholders;
- payment flows;
- affiliate/referral flows;
- tournaments as a core feature;
- chat;
- spectating;
- app-store wrapper.

V1.0 and **V1.1-A — Accounts and Identity have launched**. **V1.1-A2 —
Authenticated Online Identity Integration is deployed** and connects complete
accounts to online-room seats through short-lived signed tickets; its remaining
production browser checks are tracked in
`docs/ops/v11a-a2-release-verification.md`. Match persistence, history, replay,
ratings, leaderboard, and sponsorship stay out of scope until the V2 milestone
that covers them is activated. Full English/i18n is not part of V2.

**V2** (`docs/shaxda-v2.md`, specs in `docs/specs/`) is specified and frozen.
H1 Match Persistence, H2 Match History and Detail, X1a Product Analytics,
X1b Online Counters, R1 Rating System, R2 Rated Play Rules, R6-core Ranking
Integrity, and A3 Account Deletion are
activated for local implementation. Wave 4 (H3 Replay Viewer, H4 Match
Statistics, R3 Leaderboard, R4 Profile Statistics, and R5 Head-to-Head and
Rating History) is activated for local implementation (founder, 2026-12-07);
R3 still adopts the rank snapshot before the leaderboard lists more than about
1,500 accounts. No V2 implementation starts before its
spec is `frozen` in `docs/specs/README.md` **and** its milestone is activated.
Do not pre-apply the V2 §6 rule changes; each lands in the first
commit of the milestone that needs it. Precedence between the PRD and the V2
documents is set in `docs/shaxda_prd.md` §27.

**AI1 — AI Opponent** (`docs/specs/ai-opponent.md`) is activated for local
implementation (founder, 2026-12-06). It sits outside the V2 waves, lives in
`packages/ai`, and runs only on the player's device. AI games are never rated
and never written to the match ledger.

**G1a — Titles, Dhibco, levels** (`docs/specs/g1-progression.md`) is
activated for local implementation (founder, 2026-12-06). G1 sits outside
the V2 waves. Titles, Dhibco, and levels are computed from `player_rating`
and never stored, and only processed rated events count. Slices G1a.1, .2,
.3, and .5 may start now; G1a.3 adds the fields to the existing public
rating route only, and the profile page gains them when R4 is activated.
G1a.4 waits for the Mobile API v1 contract and G1a.6 for the mobile app,
both from mobile M0. G1b (boards and stones), G1c (period boards), and G1d
(share images) are activated for local implementation (founder, 2026-12-07).
Codex builds G1 where it can, one slice at a time; G1 §8 names the slices
Claude Opus takes.

## Source-of-Truth Documents

Read these before relevant work:

1. `docs/shaxda_prd.md`
   - Product, tech stack, architecture, infrastructure rules, build workflow, and phased roadmap.
   - Work tasks should follow the phase/track order in this file.

2. `docs/shaxda_game.md`
   - Exact Shaxda rules, board, terms, phases, jare, repeated jare, irmaan, blocked-player handling, and win/draw conditions.
   - Required before rules-engine, move-validation, board-model, replay, or online-sync work.
   - Authoritative over assumptions for game rules.

3. `docs/shaxda_brd.md`
   - Business, brand, and revenue strategy later.
   - Do not create monetization features in V1.0 unless this document and the PRD are updated.

## Locked Stack — Do Not Substitute

- TypeScript
- pnpm workspaces + Turborepo
- SvelteKit on Cloudflare Workers/static assets using the native Cloudflare adapter
- SVG + Svelte motion/transitions
- Tailwind CSS + shadcn-svelte
- Native Web Audio for sound
- Cloudflare Workers
- Cloudflare Durable Objects + WebSockets
- Cloudflare D1 + Drizzle ORM when persistence is introduced
- Guest mode for casual invite games (preserved when accounts are introduced)
- Zod for validation
- Somali-only V1.0 content with future-friendly copy structure
- `@vite-pwa/sveltekit`
- Vitest
- Workers Vitest pool / Miniflare
- Playwright
- Mobile app (mobile phase, founder 2026-12-06): Expo with dev-client builds,
  React Native, Expo Router, `@shopify/react-native-skia` for the board,
  `react-native-reanimated` + `react-native-gesture-handler`, `expo-haptics`,
  `expo-secure-store`, jest-expo for app UI tests, and Maestro for app
  end-to-end flows

Better Auth and Google OAuth belong to the shipped V1.1-A account milestone and
must live in the SvelteKit web Worker. V1.1-A2 permits the game Worker to verify
short-lived HMAC identity tickets. H1 permits a game Worker D1 binding to the
same database as the web Worker in each environment. The Match Durable Object
writes the match ledger. X1b permits the game Worker to increment the fixed P13
counters in `event_daily`. The game Worker reads only its own write results and
has no Better Auth, session-cookie access, or auth-table reads. Do not introduce Paraglide/Inlang, an
English UI, or an `/en` route tree (not part of V2; English discovery pages are
the one exception, see UI / Content), and do not start match persistence, history,
replays, ratings, or leaderboard work until the V2 milestone that covers it is
activated.

## Build Principles

### 1. Engine First

The package `packages/game-engine` is the single source of truth for Shaxda rules.

It must be pure TypeScript with no dependency on:

- Svelte;
- DOM;
- Cloudflare;
- D1;
- WebSockets;
- localStorage;
- IndexedDB;
- Zod.

The web UI and the server must both call this engine.

`packages/shared` may import `game-engine` to expose Zod schemas, WebSocket protocol contracts, and canonical fixtures. The engine must never import `shared`.

`packages/ai` may import `game-engine` and nothing else. It never re-implements the rules: every action it returns comes from the engine's `legalActions`, and every position it looks at from `applyAction`.

### 2. Functional Before Beautiful

Make each feature work correctly first. Then add polish, motion, sound, and visual quality.

Do not polish a broken interaction.

### 3. Small Chunks, Honest Commits

One logical unit per commit.

For rules and backend logic, prefer TDD:

```txt
test(engine): cover repeated jare
feat(engine): enforce repeated jare
```

### 4. Local-First, $0 Development

Everything should run locally:

```bash
pnpm dev
wrangler dev
pnpm test
```

Wrangler/Miniflare simulate Workers, Durable Objects, and D1 locally.

Do not point local work at remote Cloudflare resources unless the task is explicitly about deployment.

V1.1-A account development uses a local D1 database through Wrangler/Miniflare.
Preview and production D1 migrations are operational deployment steps, never a
side effect of local tests.

### 5. No Monetization in V1.0

Do not add:

- ads;
- sponsor slots;
- sponsor placeholders;
- sponsor pages;
- payment flows;
- affiliate links;
- programmatic ads.

Monetization is post-V1 only after the game is finished and has users.

## Non-Negotiables

### Cloudflare / Cost

- Match Durable Objects must use the WebSocket Hibernation API: `ctx.acceptWebSocket(...)`.
- Do not use normal WebSocket `accept()` in match Durable Objects.
- Do not use `setInterval` in match Durable Objects.
- Avoid `setTimeout` for match lifecycle.
- Use Durable Object alarms for cleanup.
- The K1 matchmaking queue Durable Object follows the same rules: it uses
  `ctx.acceptWebSocket(...)`, no `setInterval`, no lifecycle `setTimeout`, and
  keeps an alarm only while someone waits or a handoff is unfinished. It
  accepts only verified single-use queue tickets and writes only the
  allowlisted `queue_*` counter upserts.
- Add tests or review checks proving idle rooms can hibernate where possible.
- Getting hibernation wrong can bill wall-clock per match and create a large cost swing.

### Online Authority

- Online play is server-authoritative.
- Client may preview and animate moves.
- Server validates every online move through `game-engine`.
- Server rejects illegal moves.

### Data

- Do not write every move as a D1 row.
- Active match state lives in the Durable Object.
- Completed account-vs-account persistence follows the H1 ledger contract.
- Guest games contribute to daily aggregate counters without saving match history
  or identifiers.
- If D1 is introduced for V1.0, keep it to tiny summary/operational events.
- Index every common D1 query.
- Avoid full-table scans.

### Ratings (R1, R2, R6-core)

- The web Worker decides each saved match in ledger ingestion order (`seq`),
  under a lease and an atomic fence. The game Worker only sends a hint.
- The match and participant ledger is immutable. Rebuilding in the same
  order reproduces the published ratings. Apply corrections by rebuilding.
- Public rating records count processed rated events only.

### Validation

- Validate every WebSocket message with Zod.
- Validate every API payload with Zod.
- Treat client input as untrusted.

### UI / Content

- Somali is the only language of the game and app UI.
- Do not add an English UI, an `/en` route tree, or a language toggle.
- Exception, approved by the founder on 2026-12-06 (D1 in
  `docs/growth/discovery-plan.md`): English is allowed on discovery surfaces
  only. These are the store listings, one English Shax guide page, an English
  FAQ, a press kit and English video titles. Each English page sets its own
  `<html lang>` and links to its Somali version.
- Preserve Somali terms such as `shaxda`, `jare`, and `irmaan`.
- Marketing/rules pages may use SSR once account-aware navigation is enabled;
  `/local` and `/online` must remain prerendered, client-only gameplay routes.
- After the mobile apps launch, `/learn` and `/local` stay on the web
  permanently (D2 in `docs/growth/discovery-plan.md`), and so does the
  account-deletion page that Google Play requires.
- Gameplay should be client-rendered and not invoke Workers on every local interaction.

### Accounts / Identity (V1.1-A / V1.1-A2)

- Auth lives in the SvelteKit web Worker at `/api/auth/*`; do not add Better Auth,
  cookies, or session validation to the game Worker or change Turnstile. The H1
  ledger binding does not grant access to auth tables.
- The game Worker may verify V1.1-A2 HMAC identity tickets at room create, join,
  and reconnect only. It must fail closed when a supplied ticket cannot be
  verified and must never silently downgrade that connection to a guest.
- Google and Apple are the only providers (mobile phase, founder 2026-12-06;
  Apple lands with mobile lane L4). Native apps send the provider ID token to
  Better Auth in the web Worker. Do not add email/password authentication.
- Every mutation derives ownership from the server session and validates all
  input. Never accept a user id from the browser.
- Email and provider identity are private. Public profiles expose only the
  confirmed username and the explicitly selected avatar.
- Guest local and online play continue to work without an account.
- Active account-owned room seats are allowed in V1.1-A2. The permanent user id
  is private ownership data; only the username/avatar snapshot may be broadcast.
- The first game in every online room starts at a random seat and rematches
  alternate the starting seat. The client uses authoritative state to identify
  the acting seat.
- Invite games are friendly and private by default. Rated play requires both
  players to consent before play starts and makes results and replays public.
  R2 adds the consent handshake. After the first accepted non-terminal action,
  resignation or a valid claim is a loss in every phase. Endings before play
  begins save nothing.
- A3 account deletion stops identity tickets at request time. Pending accounts
  may sign in to see or cancel their request, and open game sockets can finish.
  Finalization preserves the match ledger and rating events.
- An English UI remains out of scope.

## Repository Layout

```txt
mobile/             # Expo app for iOS and Android (mobile phase)
web/                # SvelteKit site + game UI + PWA; API backend for the app
worker/             # Cloudflare Worker + Durable Objects

packages/
  game-engine/      # Pure TypeScript Shaxda rules and dependency-free contracts
  ai/               # On-device AI opponent (AI1); imports game-engine only
  shared/           # Zod schemas + WebSocket protocol + canonical fixtures
  db/               # D1 + Drizzle schema and queries when persistence is needed
  i18n/             # Somali messages/content scaffold; English later if added
  ui/               # Shared UI and design tokens

docs/
  shaxda_game.md    # exact game rules
  shaxda_prd.md     # product/tech/infra/roadmap source of truth
  shaxda_brd.md     # business strategy later
```

## Current Roadmap

Use the phased roadmap in `docs/shaxda_prd.md`.

```txt
Phase 0: F0 foundation + F1 contracts/fixtures
Phase 1: A2/A3 engine, B1 board UI, C1 content, D1 DO spike, E1 assets
Phase 2: L1 local game, then L2/L3/L4 polish/sound/PWA
Phase 3: O1/O2/O3 guest online play/resilience/hardening
Phase 4: Q1 QA, BETA1 community beta, P1 launch
V1.1: A accounts (shipped) -> A2 online identity (deployed; production checks open)
V1.1-B/C: superseded by V2 (docs/shaxda-v2.md); V1.1-D English: not in V2
```

F1 contracts are the parallelism gate for A2, A3, B1, and O1. C1, D1, and E1 may run earlier only if they do not define or consume game state/action contracts.

After F1 is merged and marked frozen, contract changes require an explicit contract-change commit and all active workspaces must rebase.

F0 remote Cloudflare deployment verification is deferred to D1/P1. Do not point local Phase 0 work at remote Cloudflare resources unless the task is explicitly about deployment.

## How to Work a Task

1. Find the task/phase in `docs/shaxda_prd.md`.
2. Read any relevant source document:
   - rules work -> `docs/shaxda_game.md`;
   - Durable Object / D1 / online / infrastructure work -> `docs/shaxda_prd.md`.
3. Implement the smallest working slice.
4. Add or update tests.
5. Run checks.
6. Commit one logical change.

## Mobile Phase

The mobile phase is activated (founder, 2026-12-06). Its source of truth is
`docs/mobile/README.md`; the founder's decisions are in
`docs/mobile/fable-5.2-mobile-prompt.md`.

- Mobile is the product. When the app is in both stores the website becomes a
  landing page; `/learn` and `/local` stay on the web, and the web Worker stays
  the API backend. Web online play, history, profiles, and account pages retire
  only at the launch gate.
- The app imports `game-engine`, `ai`, `shared`, and `i18n`; it never forks
  the rules. Every API payload and WebSocket frame is validated with Zod on
  both ends.
- After M0, work fans out into lanes, one git worktree and one session per
  lane, each owning its paths exclusively. A change outside a lane's paths is a
  request to the integrator, who merges lanes into `main` in order and owns the
  lockfile, the root `package.json`, `AGENTS.md`,
  `packages/shared/src/index.ts`, and `mobile/app/_layout.tsx`. This replaces
  "work on local `main`" for lane work only.
- No lane builds against a contract until `docs/mobile/README.md` lists it as
  frozen.
- Codex builds wherever it can; Claude Opus takes what Codex cannot do
  properly and reviews visual work.

## Conductor Workflow

Conductor uses isolated workspaces/worktrees. You do **not** need to manually create branches outside Conductor for every milestone.

Use:

```txt
One Conductor workspace = one focused task/phase branch/review flow.
```

Name workspaces clearly:

```txt
f1-contracts-fixtures
a2-advanced-engine
b1-board-ui-fixtures
c1-somali-content
d1-do-hibernation-spike
o1-online-gameplay
```

Correct sequencing:

```txt
1. Finish/merge F0 if it is not already merged.
2. Close F1 contracts and fixtures.
3. After F1 freezes, fan out A2/A3, B1, and O1-dependent work.
4. C1, D1, and E1 can run before F1 only under the no-contract-touch rule.
```

## Required Commands

Run relevant commands before completing a task:

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

Worker/Durable Object tasks:

```bash
pnpm test:worker
```

End-to-end tasks:

```bash
pnpm test:e2e
```

`pnpm test:e2e` builds and serves its own bundle from tracked fixtures. Never
tell a developer to move `.dev.vars` or `web/.env.production` aside, and never
add a script that reads, renames, or deletes them. Changes to the E2E harness
must keep `pnpm check:e2e-isolation` passing; `pnpm check` runs it.

## Commit Conventions

Use Conventional Commits with scopes:

```txt
feat(engine): ...
test(engine): ...
feat(ai): ...
feat(web): ...
fix(online): ...
perf(db): ...
docs: ...
chore: ...
build: ...
ci: ...
style: ...
refactor: ...
```

One commit = one logical change.

Do not create a "build full game" commit.

## Definition of Done

A task is done only when:

- the PRD phase/task is complete;
- tests are added or updated where appropriate;
- lint/typecheck/tests/build pass;
- no V1.0-excluded feature was added;
- the diff is small enough to review;
- the commit message follows the project convention.
