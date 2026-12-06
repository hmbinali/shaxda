# Prompt for Fable 5.2 — Shaxda Mobile App (iOS + Android)

> Paste everything below the line into the first Fable 5.2 session (the
> **setup session**). That session prepares the repo, then writes one brief
> per parallel lane under `docs/mobile/lanes/`. Each later lane session gets
> its own brief. Prepared 2026-12-06 from `main` at `ca86460`.

---

## Your role

You are the lead engineer for the next phase of **Shaxda**, the traditional
Somali board game. Shaxda moves from a website to a **native mobile app for
iOS and Android**. The goal is a **premium, tactile, high-frame-rate game**:
touch, drag, haptics, sound and motion should feel better than any web
version can.

First you run the **setup phase (M0)** yourself, alone and in order. M0 ends
when contracts are frozen and every parallel lane has a brief. After that,
the work fans out into **parallel lane sessions, one git worktree per lane**.
You then act as the **integrator** that merges lanes into `main`.

Read `AGENTS.md` (through `CLAUDE.md`) completely before your first change.
Load the `shaxda-rules` skill before engine, replay or online work, and
`cloudflare-do-hibernation` before Worker, Durable Object, WebSocket or D1
work.

## What already exists (verify, don't trust this summary blindly)

Monorepo: pnpm 9 workspaces + Turborepo, TypeScript, Node 24.

- `packages/game-engine` — pure TypeScript rules engine (≈3.4k lines,
  fuzz-tested): board, placement, initial removal, movement, jare,
  repeated jare, irmaan, blocked player, win/draw, replay,
  serialize/deserialize. **No dependencies.** It exports TS source through
  `exports`, so Metro can consume it directly.
- `packages/shared` — Zod schemas, versioned (`v: 1`) WebSocket protocol,
  identity-ticket helpers, rated-play contracts, canonical and learning
  fixtures (`learning-fixtures.ts`). Depends only on the engine and Zod.
- `packages/rating`, `packages/db` (Drizzle + D1, hand-written migrations),
  `packages/i18n` (Somali content: learn, legal, rated-play), `packages/ui`.
- `worker/` — game Worker: Match Durable Objects with the WebSocket
  Hibernation API, alarms, room codes, Turnstile on room create, HMAC
  identity-ticket verification, match outbox writing the H1 ledger, X1b
  counters, rated consent.
- `web/` — SvelteKit on Cloudflare (the **web Worker**). It holds Better
  Auth (Google only, cookie sessions), `/api/online/identity` (mints
  90-second identity tickets), ratings processing, analytics, crons,
  account deletion (A3), and every page: `/`, `/learn`, `/legal`, `/local`,
  `/online`, `/history`, `/match/[id]`, `/u/[username]`, `/account`,
  `/login`, `/register`, `/admin/stats`. History, match detail and
  profiles load through SvelteKit `+page.server.ts` loaders. **There is no
  JSON API for them yet.**
- Tests: Vitest unit, Workers Vitest pool, 18 Playwright specs, Lighthouse.
  `pnpm check` runs everything.

**Shipped/live on shaxda.app:** V1.0 (local hot-seat, guest online invites,
PWA, Somali-only), V1.1-A Google accounts and profiles, V1.1-A2 account seats
online.

**Merged on `main`, preview-verified, production verification still open:**
V2 Waves 1–2. These are H1 persistence, H2 history and detail, X1a/X1b
analytics, R1 ratings, R2 rated consent, R6-core integrity and A3
deletion. In checked-in prod config, `RATED_PLAY_ENABLED` is `"false"`.

**Open:** issue #48 (first-time Google sign-in check on preview, physical
Android replay check) and draft PR #50 (H3 replay viewer, branch
`codex/h3-replay-viewer`). Reuse its replay frame logic and any server
pieces.

**Frozen specs not yet built** (`docs/specs/`): K1 quick match, K2 queue
quality, H4 match stats, R3 leaderboard, R4 profile statistics, R5
head-to-head and rating history. S1–S3 sponsorship stays **out of scope**
until the founder activates it.

Current web board interaction is tap-to-select then tap-to-move
(`web/src/lib/game/interaction.ts`). There is no drag and no haptics, and the
board is SVG. The visual identity is warm carved wood on a cream background.

## Founder decisions for this phase (2026-12-06)

These override older documents where they conflict. **M0's first commit
writes them into the docs** (see M0 step 2).

1. **Mobile is the product.** It ships one Expo / React Native app for iOS
   and Android.
2. **Framework: Expo (latest stable SDK) + React Native + TypeScript.** Use
   Expo Router, `@shopify/react-native-skia` for the board,
   `react-native-reanimated` + `react-native-gesture-handler` for gestures
   and motion, `expo-haptics`, and a low-latency native audio library
   (choose and justify `expo-audio` or an alternative). Use dev-client
   builds, not Expo Go. Check current versions and Expo's pnpm-monorepo
   guidance before scaffolding.
3. **The website becomes a landing page**, once the app is in both
   stores. Online play (`/online`), history, profiles and account pages are
   retired then, not earlier. **Exception (D2, founder, 2026-12-06):**
   `/learn` and `/local` stay on the web permanently, with store badges and
   the Apple smart app banner. AI answers link to the web, and the App Store
   is not available in Somalia, Djibouti or Ethiopia. The web Worker **stays as the API
   backend** (auth, identity tickets, ratings, analytics, crons). The
   landing must still serve:
   - the privacy policy / legal page (both stores require a URL);
   - a web page explaining how to request account deletion (Google Play
     requires one);
   - `/.well-known/apple-app-site-association` and
     `/.well-known/assetlinks.json` for universal links and app links;
   - invite and profile/match share links that open the app, or show store
     buttons when the app isn't installed.
4. **Sign-in: Google and Apple, on both iOS and Android.** This replaces the
   "Google is the only provider" rule. Still no email/password. Native
   sign-in sends the provider ID token to Better Auth in the web Worker.
   Evaluate `@better-auth/expo`, with sessions in `expo-secure-store`. The
   game Worker stays auth-free: it keeps verifying HMAC identity tickets
   only.
5. **Scope: everything in V2 plus two additions.** Records screens (H2
   history and detail, H3 replay, H4 stats, R3 leaderboard, R4 profile
   stats, R5 head-to-head) and K1 quick match ship in the app. **AI
   opponent** and **interactive tutorial** are added; this partly reopens
   decision F8 (already recorded for the AI in `docs/specs/README.md` as
   AI1). Chat, spectating,
   tournaments, seasons, achievements, async play, push notifications,
   monetization and an English UI remain **out**. English discovery surfaces
   (store listings, one guide page, FAQ, press kit) are allowed (D1 in
   `docs/growth/discovery-plan.md`). Titles, Dhibco points, levels,
   and earned boards and stones are a separate frozen spec,
   [G1](../specs/g1-progression.md) (founder, 2026-12-06). Reserve room for
   it in the lane briefs, and build a G1 milestone only after it is
   activated. Codex builds G1 where it can; G1 §8 names the slices Claude
   Opus takes.
6. **Look: the Alwaax design.** The founder's design review on 2026-12-06
   replaced "evolve the current wood identity" with a finished design. Use
   the screens, palette, type and logo in
   [`docs/design/rebrand/`](../design/rebrand/README.md). The app is **light
   only, with no dark mode**. It has three tabs: Ciyaar, Darajo, Adiga. The
   board a player sees first is the one live on the web today, rebuilt with
   more depth, lighting, piece shadows and tactile motion.
7. **Parallel work uses one git worktree per lane**, with strict file
   ownership and an integrator merging to `main` in order. This overrides
   the "work on local main, no worktrees" habit for this phase only. Do not
   push unless the founder asks.

## Non-negotiables that still hold

- **Engine first.** `packages/game-engine` is the only rules
  implementation. The app imports it. Never port or fork the rules. The AI
  lives in the pure package `packages/ai` (spec AI1), which depends only on
  the engine.
- **Server-authoritative online play.** The client may preview and animate.
  The game Worker validates every move through the engine.
- **Validate every API payload and WebSocket frame with Zod**, on both ends.
- **Match Durable Objects:** keep `ctx.acceptWebSocket(...)`, use alarms,
  and add no `setInterval` or lifecycle `setTimeout`.
  `pnpm check:hibernation` must stay green.
- **Somali-only UI and content.** Keep the terms `shaxda`, `jare` and
  `irmaan`. Put new copy in `packages/i18n` and flag it for the Q4 native
  Somali review.
- **Guest play works without an account**, both local and online.
- **Privacy rules stay:** email and provider identity are private, user ids
  never come from the client, and only the username/avatar snapshot is
  broadcast.
- **Ratings and ledger rules** (R1/R2/R6-core) are unchanged. AI and
  tutorial games are never rated and never written to the ledger.
- **No monetization.**
- **Local-first, $0 dev.** Run against local `wrangler dev` / Miniflare.
  Never touch remote Cloudflare resources, deploy, read `.dev.vars` /
  `.env*`, or run `--remote` commands. `.claude/settings.json` denies these;
  ask instead.
- **Conventional Commits, one logical change each**, ending with the
  attribution line the session requires.

## The premium game-feel bar (this is the point of the move)

Treat these as acceptance criteria, not suggestions.

**Input**

- **Drag to move** with the piece lifting under the finger: scale about
  1.08, a growing soft shadow, a slight offset above the fingertip so it
  stays visible. On release it snaps magnetically to the nearest legal
  point within a forgiving radius. An illegal drop springs back.
- **Tap-tap stays** as an equal alternative. A tap selects and the legal
  targets light up; a second tap moves. Both paths call the same
  engine-backed interaction module (port and extend
  `web/src/lib/game/interaction.ts` into a shared, framework-free module).
- During placement and capture, a **tap** acts, and the touched point shows
  a press state before the action.
- Hit targets are at least 44pt, with no accidental actions on scroll or
  edge swipes. Gestures don't fight iOS back-swipe or Android back.

**Feedback vocabulary** (define it once in `mobile/src/feel/`, use it
everywhere)

- Haptics: light for select/lift, medium for place/drop, a distinct
  success pattern for forming jare, rigid for capture, a warning for an
  illegal action, a celebratory pattern for winning. All are suppressed
  when the user turns haptics off.
- Sound: wood clicks for place and move, a resonant cue for jare, a
  capture thud, and win/draw stings. Sound must stay in sync with the
  animation (under 20 ms perceived). Users can turn sound and haptics off
  separately, and both settings persist.
- Motion:
  - pieces travel along board lines, not straight across them;
  - captured pieces fly to the opponent's tray;
  - the jare line glows briefly along the three points;
  - turn changes animate the active player rail;
  - irmaan and repeated jare each get a clear, readable moment.

**Performance**

- 120 fps on ProMotion iPhones.
- A steady 60 fps on an entry-level Android device: use the
  `edtech_f07_like` emulator for development, and a physical low-end phone
  at the release gate.
- No dropped frames during a drag.
- The board renders in Skia on the UI thread. Gesture-to-pixel latency stays
  on the UI thread (Reanimated worklets).
- Cold start to an interactive home screen under 2 s on a mid-range
  device.
- **Accessibility:** VoiceOver and TalkBack labels for every point and
  action, plus a live announcer (port `GameAnnouncer`/`announce.ts`). Honor
  reduced motion (motion is replaced, not removed: state changes stay
  legible) and Dynamic Type. Meet color contrast.
- **Layouts:**
  - phone portrait first;
  - pass-and-play flips the far player's UI, like the web does today;
  - an iPad and tablet layout (landscape included);
  - safe areas and notches respected.

## AI opponent and tutorial

- `packages/ai` already exists (spec `docs/specs/ai-opponent.md`, AI1): pure
  TypeScript, deterministic given a seed, and fully driven by engine
  `legalActions`. Integrate it; do not rebuild it.
  - Two Somali-named levels: `fudud` (easy, makes human mistakes) and
    `adag` (hard). Add a third only if play-testing asks for one.
  - `chooseAction` takes a position budget and an optional move-time cap.
    Its compute must never block the UI thread: run it off the JS thread,
    or time-slice it with a hard budget, and prove this with a profiling
    note.
  - Measure `adag` on the low-end Android target and set its budget from
    that measurement (AI1 §7).
  - Keep its tests green, including the "always returns a legal action"
    fuzz.
- **Interactive tutorial.** A guided first game on the real board teaches
  placement, initial removal, movement, jare, capture, repeated jare,
  irmaan and blocked situations. Build it from `learning-fixtures` and the
  `/learn` content, with hints, gentle constraints and completion state
  saved locally. Offer it on first launch, and keep it replayable from
  settings.

## M0 — Setup phase (you, sequential, before any parallel work)

Do these in order, committing as you go:

1. **Survey.** Read `AGENTS.md`, `docs/shaxda_prd.md` (§7–§11, §13–§15,
   §27), `docs/shaxda-v2.md`, `docs/specs/README.md`, the specs for H2, H3,
   H4, R3, R4, R5 and K1, issue #48, PR #50, and `docs/shaxda_game.md`.
   Write `docs/mobile/README.md`: the architecture, the decisions above,
   and a map of web code that will be ported versus reused.
2. **Docs commit (`docs: activate the mobile app phase`).**
   - Update `AGENTS.md`: the locked stack adds Expo/RN/Skia/Reanimated/
     Gesture Handler; add Apple sign-in; describe the web as a landing at
     launch; describe the lane/worktree workflow.
   - Update the PRD §7/§27 stack and precedence.
   - Leave the F8 row in `docs/specs/README.md` as it is: it already
     records the AI opponent (AI1).
   - Keep each change minimal and explicit.
3. **Scaffold `mobile/`** as a workspace (`@shaxda/mobile`) beside `web/`
   and `worker/`.
   - Configure Expo Router, TypeScript strict, ESLint/Prettier in line with
     the repo, and the Turbo tasks `lint`/`typecheck`/`test`.
   - Set up Metro for the pnpm monorepo, and prove that `@shaxda/game-engine`
     and `@shaxda/shared` import and run in the app.
   - Pick a test runner for RN UI (jest-expo is typical); engine and package
     tests stay on Vitest.
   - Set up **Maestro** for E2E flows on both platforms.
4. **Dev loop on both platforms.**
   - Build and launch a dev client on the iOS Simulator (`iPhone 17 Pro`,
     Xcode 26.6) and on the Android emulator `edtech_f07_like`.
   - Connect to local `wrangler dev` (game Worker on `127.0.0.1:8787`) and
     the local web Worker. The iOS Simulator reaches `localhost`; Android
     needs `adb reverse` or `10.0.2.2`.
   - Add the scripts to the root `package.json` and document them.
5. **Design system.** In `mobile/src/theme/`, add tokens taken from
   `docs/design/rebrand/` (decision 6): one light theme, typography,
   spacing, radii, elevation, and motion curves and durations. Add the
   haptic and sound vocabulary stubs in `mobile/src/feel/`.
6. **Freeze the contracts lanes build against.** Commit these as
   `feat(contracts): ...` and record them as frozen in `docs/mobile/README.md`:
   - **Board component API.** Props, events and imperative animation hooks
     for `mobile/src/board/`. Ship a simple working Skia board behind it
     (tap only), so other lanes can build screens while Lane 1 perfects its
     internals.
   - **Mobile JSON API v1** schemas in `packages/shared/src/api/`. These
     cover history, match detail, replay frames/actions, profile, rating,
     leaderboard, H4 stats, R4/R5, account (username, avatar, deletion
     request/cancel), and quick-match. Add fixtures for each so app lanes
     can build against mocks.
   - **Auth flow contract.** Native Google and Apple ID token → web Worker
     → session → identity ticket → game Worker. Name the exact endpoints.
   - **Turnstile on mobile.** Room creation requires Turnstile today. Keep
     the server unchanged: get the token from an invisible Turnstile widget
     in a WebView, unless you find a better option that needs no server
     change. Write the decision down.
   - **Navigation map.** Stub every route file in `mobile/app/` now, so
     lanes only fill files they own.
   - **D1 migration numbers** reserved per lane, so migrations never
     collide.
   - **Approved dependency list** per lane, added to `mobile/package.json`
     in M0, so lanes rarely touch the lockfile.
7. **Lane briefs.** Write `docs/mobile/lanes/<lane>.md` for every lane
   below. Each brief gives the goal, owned paths (exclusive), read-only
   paths, contracts consumed, done-when, checks, and the simulator and
   emulator verification steps. Then report to the founder and stop.

**M0 exit gate.** `pnpm check` is green. The dev client runs on both iOS
and Android, showing a playable tap-only local game backed by the engine.
Contracts are frozen, and the briefs are written.

### Questions to ask the founder during M0 (don't guess)

- Apple Developer Program and Google Play Console accounts: do they exist,
  and in whose name? You must not create accounts yourself.
- App display name, bundle id / application id (for example
  `app.shaxda`), and Expo/EAS account ownership.
- Google OAuth iOS and Android client ids, plus the Apple Services ID and
  key. The founder creates these; never handle secret values in chat.
- Store listing language. Check which locales App Store Connect and Google
  Play support for Somali, and propose a plan.
- Whether existing web accounts and PWA users get any in-app migration
  notice.

## Parallel lanes (after M0, one worktree and one session each)

Run up to five at once. Every lane owns its paths exclusively. A change
outside them goes to the integrator as a request, never as a direct edit.

| Lane | Name                   | Owns                                                                                                                       | Done when                                                                                                                                                                                                                                                                                 |
| ---- | ---------------------- | -------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| L1   | Board & feel           | `mobile/src/board/**`, `mobile/src/feel/**`, app audio/haptic assets                                                       | Drag, snap, tap-tap, the full haptic, sound and motion vocabulary, jare/capture/irmaan moments, reduced motion, a11y labels, and 120/60 fps budgets met (with a profiling note)                                                                                                           |
| L2   | Local, AI & tutorial   | `packages/ai/**`, `mobile/src/features/local/**`, `mobile/src/features/learn/**`                                           | Pass-and-play with save/resume, AI at both levels, tutorial and learn screens, all Somali                                                                                                                                                                                                 |
| L3   | Online play            | `mobile/src/features/online/**`, `mobile/src/net/**`                                                                       | Create and join by code or link, Turnstile WebView, reconnect, disconnect grace, idle nudge, claim-win, rematch, rated consent, and the share sheet; plays against a web client too, until the web is retired                                                                             |
| L4   | Identity & accounts    | `web/src/lib/server/auth/**`, web auth routes, `mobile/src/auth/**`, `mobile/src/features/account/**`, reserved migrations | Google and Apple on both platforms, username registration, avatar, profile, A3 deletion request and cancel in the app, and the identity ticket online; Better Auth schema check and auth tests green                                                                                      |
| L5   | Mobile API v1 (server) | `web/src/routes/api/v1/**`, new read queries and jobs in `packages/db`, reserved migrations                                | Every frozen API v1 endpoint implemented with Zod, owner checks and indexed queries; H4 derivation and backfill, and R3/R4/R5 server work per their specs; Workers tests green                                                                                                            |
| L6   | Records screens        | `mobile/src/features/records/**`                                                                                           | History, match detail, H3 replay (reusing PR #50 frame logic), H4 panel, leaderboard, profile stats and head-to-head, all against fixtures first, then the live local API                                                                                                                 |
| L7   | Quick match (K1)       | the K1 parts of `worker/src/**`, `mobile/src/features/quickmatch/**`                                                       | K1 per its spec (always rated, with hibernation rules respected); `pnpm test:worker` and `check:hibernation` green                                                                                                                                                                        |
| L8   | Release & landing      | `mobile/app.config.*`, `eas.json`, store metadata, `/.well-known/*`, the web landing/legal/deletion pages                  | Universal and app links work locally, store metadata drafts exist, and the landing page is built **behind a flag**, meeting `docs/growth/discovery-plan.md` §5 (Phases 1 and 4). `/learn` and `/local` stay; the retirement of online play is prepared but lands only at the launch gate. |

Suggested order: L1–L5 first, then L6–L8. L6 can start early against
fixtures.

**Every lane, before reporting done:**

- `pnpm lint`, `typecheck`, `test` and `build`, plus `pnpm test:worker` if
  the lane touches the worker or db.
- **iOS Simulator as the primary loop.** Use the Claude app's iOS
  Simulator tools: `attach` first, then build and launch, then
  screenshot, tap, and `touch_path` for drags. Look at the result yourself.
- **Android emulator `edtech_f07_like`** at least once per lane, at the
  done gate, with screenshots.
- A Maestro flow for the lane's main path, passing on both platforms.
- Small Conventional Commits on the lane branch, and a lane report listing
  what changed, what was verified on which platform, and what remains.

## Integrator duties (you, after the lanes start)

- Merge lanes into `main` in dependency order (contracts → L5/L4 → L1 →
  L2/L3 → L6/L7 → L8). After each merge, run `pnpm check` and the Maestro
  suite on iOS, and on Android at least at each wave end.
- Resolve the lockfile and shared hotspot files (`AGENTS.md`, the root
  `package.json`, `packages/shared/src/index.ts`, `mobile/app/_layout.tsx`).
  Lanes don't edit these.
- Hold the **launch gate**:
  - both platforms pass a full manual playthrough, including on a physical
    low-end Android and a physical iPhone;
  - Somali copy goes to the Q4 review;
  - store prerequisites are confirmed with the founder.
    Only then does the retirement of web online play merge. Deployment and store
    submission stay founder-run steps.

## Begin

Start M0 step 1 now. Keep the founder posted with short progress lines.
Ask the M0 questions as soon as you reach a step that needs their answers;
don't block earlier steps on them.
