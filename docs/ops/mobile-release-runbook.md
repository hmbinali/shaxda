# Mobile release runbook: the backend the app needs

This runbook takes both Workers from the August V1.1-A2 production build to
the code on `main` that the mobile app talks to. It covers preview first, then
production, then the values that only exist after the first Play upload and the
Apple app record.

The founder runs every command below that touches Cloudflare. Agents never run
deploys, `wrangler secret`, or remote D1 commands. Run each block from the
repository root unless it says otherwise. Never paste a secret value into a
chat, an issue, a commit or a tracked file.

Written 2026-12-08 against `main` at `7cdd0b0` plus the fixes on
`claude/backend-release-0285c8` (worker tests, and the Apple association file
served without D1). The release commit must include them. The [inventory](#1-inventory) records what each environment lacks,
and [§2](#2-what-was-proven-locally-on-2026-12-08) records what was proven
locally before this runbook was handed over.

## 0. Where things stand

| Environment                  | Game Worker                                                                                                                     | Web Worker                       | D1 (shared by both Workers)                          |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- | ---------------------------------------------------- |
| Production                   | `shaxda-worker`, August A2 build                                                                                                | `shaxda-web`, August A2 build    | `shaxda-db`: `0000` only                             |
| Preview                      | `shaxda-worker-preview`, 2026-11-14                                                                                             | `shaxda-web-preview`, 2026-11-14 | `shaxda-db-preview`: `0000`–`0005`                   |
| Not deployed anywhere remote | K1 quick-match queue, Wave 4 routes, G1 progression, Mobile API v1 (`/api/v1/*`), Apple sign-in, app-link files, auth purge job |                                  | `0012_player_cosmetic.sql`, `0014_session_purge.sql` |

Read-only probes of `https://shaxda.app` on 2026-12-08:

| Request                                          | Result                                    |
| ------------------------------------------------ | ----------------------------------------- |
| `GET /health`                                    | `200 {"ok":true,"service":"shaxda"}`      |
| `GET /`, `/learn`, `/local`, `/online`, `/login` | 200                                       |
| `GET /api/auth/get-session`                      | `200 null`                                |
| `GET /api/online/identity`                       | `200 {"status":"signedOut"}`              |
| `GET /history`, `/leaderboard`, `/quickmatch`    | 404                                       |
| `GET /api/v1/me`, `/api/v1/config`               | 404                                       |
| `GET /.well-known/apple-app-site-association`    | 404                                       |
| `GET /.well-known/assetlinks.json`               | 404                                       |
| `GET /queue/ws`                                  | 404 (web Worker; no `/queue/*` route yet) |
| `GET /rooms/ABCDEF`                              | `404 {"error":"Not found"}` (game Worker) |

## 1. Inventory

### 1.1 Wrangler configs

| File                              | Worker                  | Used by                                 |
| --------------------------------- | ----------------------- | --------------------------------------- |
| `worker/wrangler.toml`            | `shaxda-worker`         | local `wrangler dev` only (dev vars)    |
| `worker/wrangler.preview.toml`    | `shaxda-worker-preview` | `pnpm deploy:preview:worker`            |
| `worker/wrangler.production.toml` | `shaxda-worker`         | `pnpm deploy:worker`                    |
| `web/wrangler.jsonc`              | `shaxda-web`            | `pnpm deploy:web`, and local `vite dev` |
| `web/wrangler.preview.jsonc`      | `shaxda-web-preview`    | `pnpm deploy:preview:web`               |

The `*.e2e.*` configs belong to the test harness and are never deployed.

Game Worker, preview against production: only the name, `workers_dev`,
`ALLOWED_ORIGIN`, `RATED_PLAY_ENABLED` (preview `"true"`), the D1 database,
the `RATINGS` target service, and the four production routes differ. Bindings,
Durable Object classes, migration tags, the other flags and the rate-limit
namespace are identical.

| Setting                | Preview                                                     | Production                                                                         |
| ---------------------- | ----------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `name`                 | `shaxda-worker-preview`                                     | `shaxda-worker`                                                                    |
| `workers_dev`          | `true`                                                      | `false`                                                                            |
| `ALLOWED_ORIGIN`       | `https://shaxda-web-preview.shaxda.workers.dev`             | `https://shaxda.app`                                                               |
| `RATED_PLAY_ENABLED`   | `"true"`                                                    | `"false"`                                                                          |
| Routes                 | none                                                        | `shaxda.app/queue/*`, `shaxda.app/rooms*`, `shaxda.app/health`, `shaxda.app/ops/*` |
| D1 `DB`                | `shaxda-db-preview` (`5a84ac83-…`)                          | `shaxda-db` (`b84cc232-…`)                                                         |
| `RATINGS` service      | `shaxda-web-preview` / `RatingsEntrypoint`                  | `shaxda-web` / `RatingsEntrypoint`                                                 |
| DO bindings            | `MATCH_ROOM`, `MATCH_COORDINATOR`, `MATCH_QUEUE`            | same                                                                               |
| DO migrations          | `v1` MatchRoom, `v2` RoomCoordinator, `v3` MatchmakingQueue | same                                                                               |
| `MATCH_OPS_RATE_LIMIT` | namespace `1002`, 20 per 60 s                               | same namespace `1002` (see [§9](#9-conflicts-and-loose-ends))                      |

Web Worker, preview against production: the name, `workers_dev`, the route,
`AUTH_BASE_URL`, the D1 database and the analytics rate-limit namespace
differ. Both have the `* * * * *` cron, the `ASSETS` binding and the same
flags.

| Setting                | Preview                                         | Production                      |
| ---------------------- | ----------------------------------------------- | ------------------------------- |
| `name`                 | `shaxda-web-preview`                            | `shaxda-web`                    |
| `workers_dev`          | `true`                                          | `false`                         |
| Route                  | none                                            | `shaxda.app/*`                  |
| `AUTH_BASE_URL`        | `https://shaxda-web-preview.shaxda.workers.dev` | `https://shaxda.app`            |
| D1 `DB`                | `shaxda-db-preview`                             | `shaxda-db`                     |
| `ANALYTICS_RATE_LIMIT` | namespace `1802`                                | namespace `1801`                |
| Cron                   | `* * * * *`                                     | `* * * * *` (new in production) |

Production routing: the game Worker's four routes are more specific than the
web Worker's `shaxda.app/*`, so `/queue/*`, `/rooms*`, `/health` and `/ops/*`
reach the game Worker and everything else, `/api/v1/*` included, reaches the
web Worker.

### 1.2 D1 migrations

Both Workers bind the same database in each environment. Apply migrations
through the **web** config. Wrangler records them in the `d1_migrations` table
and applies only the files that table lacks, in filename order. The gap from
`0006` to `0011` and the unused `0013` are intentional; no files are missing.

| Migration                   | What it adds                               | Preview   | Production |
| --------------------------- | ------------------------------------------ | --------- | ---------- |
| `0000_accounts.sql`         | accounts, sessions, usernames              | has       | has        |
| `0001_analytics.sql`        | `event_daily`, active-user days, job state | has       | **lacks**  |
| `0002_match_ledger.sql`     | `match`, `match_player`, ops audit (H1)    | has       | **lacks**  |
| `0003_ratings.sql`          | rating tables (R1)                         | has       | **lacks**  |
| `0004_rating_integrity.sql` | corrections, fences, audit (R6-core)       | has       | **lacks**  |
| `0005_account_deletion.sql` | deletion state and sweep indexes (A3)      | has       | **lacks**  |
| `0012_player_cosmetic.sql`  | `player_cosmetic` (G1b)                    | **lacks** | **lacks**  |
| `0014_session_purge.sql`    | `expires_at` indexes for the auth purge    | **lacks** | **lacks**  |

Every migration is additive. The live August build keeps working after they
are applied, because it never reads the new tables.

### 1.3 Durable Object migrations

| Tag  | Class              | Preview                             | Production |
| ---- | ------------------ | ----------------------------------- | ---------- |
| `v1` | `MatchRoom`        | has                                 | has        |
| `v2` | `RoomCoordinator`  | has                                 | has        |
| `v3` | `MatchmakingQueue` | **lacks** (last deploy predates K1) | **lacks**  |

`wrangler deploy` applies `v3` on the next game Worker deploy. There is no
separate step. **After `v3` is applied, `wrangler rollback` cannot go back to a
version deployed before it** (Cloudflare blocks rollbacks across a Durable
Object class change). See [§8](#8-rollback).

### 1.4 Secrets (names only)

Found by reading what the code reads (`worker/src`, `web/src`), not only the
docs. "Has" comes from the A2 release record and the Wave 1–2 preview
register. Confirm with `wrangler secret list` in [§4.3](#43-secrets) and
[§5.3](#53-secrets) before changing anything.

| Secret                            | Worker | Read by                               | Preview                               | Production | Notes                                                                                                                                                                                              |
| --------------------------------- | ------ | ------------------------------------- | ------------------------------------- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `TURNSTILE_SECRET`                | game   | `POST /rooms`                         | has (test key)                        | has        | Do not rotate in this release. Unset means Turnstile is skipped.                                                                                                                                   |
| `ONLINE_IDENTITY_SECRET`          | game   | ticket verification                   | has                                   | has        | Must equal the web value.                                                                                                                                                                          |
| `ONLINE_IDENTITY_SECRET_PREVIOUS` | game   | rotation overlap only                 | absent                                | absent     | Leave absent.                                                                                                                                                                                      |
| `MATCH_OPS_TOKEN`                 | game   | `/ops/*` and `pnpm match:ops`         | probably has (H1 rehearsal); confirm  | **lacks**  | At least 32 bytes. Keep a copy in your password manager: the CLI needs it.                                                                                                                         |
| `BETTER_AUTH_SECRET`              | web    | Better Auth                           | has                                   | has        |                                                                                                                                                                                                    |
| `GOOGLE_CLIENT_ID`                | web    | Better Auth Google provider           | has                                   | has        | The website's older web client. Unchanged.                                                                                                                                                         |
| `GOOGLE_CLIENT_SECRET`            | web    | Better Auth Google provider           | has                                   | has        |                                                                                                                                                                                                    |
| `ONLINE_IDENTITY_SECRET`          | web    | `/api/online/identity` ticket minting | has                                   | has        | Must equal the game value.                                                                                                                                                                         |
| `ANALYTICS_SALT`                  | web    | `/api/analytics/active`               | probably has (X1a rehearsal); confirm | **lacks**  | Random, at least 32 characters, distinct per environment. Missing means that route returns 503.                                                                                                    |
| `ADMIN_USER_IDS`                  | web    | `/admin/stats` allowlist              | probably has; confirm                 | **lacks**  | Comma-separated internal user ids, no spaces. Optional: missing means everyone gets 403.                                                                                                           |
| `APPLE_CLIENT_SECRET`             | web    | Better Auth Apple provider            | **lacks**                             | **lacks**  | A JWT made from the `.p8` key. Without it the Apple provider is not registered, so Apple sign-in fails on iOS and Android. Expires; see [§3.2](#32-apple-sign-in-client-secret).                   |
| `APPLE_NATIVE_CLIENT_SECRET`      | web    | Apple token grant and revoke          | **lacks**                             | **lacks**  | Same kind of JWT, but `sub` = `app.shaxda.play`. Without it iOS accounts store no token to revoke at deletion (they get the manual line). Expires; see [§7.2](#72-renew-the-apple-client-secrets). |

Nothing else is read as a secret. Apple's Team ID, Key ID, Services ID
(`app.shaxda.play.signin`) and bundle id (`app.shaxda.play`) are not secret and
are already in code or in `docs/mobile/sign-in-setup.md`.

### 1.5 Variables and flags

Tracked in the Wrangler configs. A flag is on only when its value is exactly
`"true"`.

| Variable                  | Worker     | Preview config       | Production config    | Recommended launch value                                                                                                                                                                      |
| ------------------------- | ---------- | -------------------- | -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ANALYTICS_ENABLED`       | game + web | `"true"`             | `"true"`             | `"true"` in both.                                                                                                                                                                             |
| `RATED_PLAY_ENABLED`      | game       | `"true"`             | `"false"`            | Preview `"true"`, committed (R2 §10). Production: deploy `"false"`, then `"true"` in the enabling commit once the preview checks in [§4.6](#46-verify-preview) pass. Quick match needs it on. |
| `QUICK_MATCH_ENABLED`     | game + web | `"false"`            | `"false"`            | Preview `"true"` for the checks. Production `"false"` until the scheduled beta play window (K1 §10); then game first, web second. Off: web first, then game.                                  |
| `PROGRESSION_ENABLED`     | web        | `"false"`            | `"false"`            | Preview `"true"`. Production `"false"` at deploy, `"true"` once store builds reach testers (G1 §10: migration → web off → app → on). Off only shows Heerka 1 defaults.                        |
| `ALLOWED_ORIGIN`          | game       | web preview origin   | `https://shaxda.app` | As configured. Also gates `/queue/ws`: the app sends the web origin as `Origin`.                                                                                                              |
| `AUTH_BASE_URL`           | web        | web preview origin   | `https://shaxda.app` | As configured.                                                                                                                                                                                |
| `GOOGLE_NATIVE_AUDIENCES` | web        | `438013044678-4kn2…` | same                 | Keep. It is the web client the app's Google ID tokens are issued to. Adding the Play Android client changes nothing here.                                                                     |

Build-time values for the web bundle live in the untracked `web/.env.production`.
They are inlined at build time, so changing one needs a rebuild and a web deploy.
`SHAXDA_REQUIRE_PUBLIC_ENV=1` (set by the deploy scripts) fails the build if
either origin is missing or not HTTPS.

| Variable                          | Preview value                                      | Production value at first deploy  | Later                                                                                               |
| --------------------------------- | -------------------------------------------------- | --------------------------------- | --------------------------------------------------------------------------------------------------- |
| `PUBLIC_SITE_ORIGIN`              | `https://shaxda-web-preview.shaxda.workers.dev`    | `https://shaxda.app`              | —                                                                                                   |
| `PUBLIC_WORKER_ORIGIN`            | `https://shaxda-worker-preview.shaxda.workers.dev` | `https://shaxda.app`              | —                                                                                                   |
| `PUBLIC_TURNSTILE_SITE_KEY`       | `1x00000000000000000000AA` (test key)              | the production site key           | —                                                                                                   |
| `PUBLIC_CF_BEACON_TOKEN`          | empty                                              | the Web Analytics token, or empty | —                                                                                                   |
| `PUBLIC_MOBILE_LANDING`           | empty (set `true` only to look at the landing)     | empty                             | `true` at the two-store launch gate                                                                 |
| `PUBLIC_APP_STORE_ID`             | empty                                              | empty                             | the numeric Apple ID, after the App Store Connect record exists ([§7](#7-values-that-arrive-later)) |
| `PUBLIC_ANDROID_APP_LINKS_SHA256` | empty                                              | empty                             | the Play app-signing SHA-256, after the first Play upload ([§7](#7-values-that-arrive-later))       |

The Apple association file needs no value: it is generated from the Team ID in
code and is served as soon as the new web build is live.

## 2. What was proven locally on 2026-12-08

- **D1 migrations**, on throwaway local databases in a scratch persist
  directory (the shared `web/.wrangler/state` was not touched), all with
  `wrangler d1 migrations apply --local`:
  - fresh database, every file in order: all eight applied;
  - production's path, `0000` first and then the rest: `0001`–`0005`,
    `0012` and `0014` applied on top;
  - preview's path, `0000`–`0005` first and then the rest: only `0012` and
    `0014` applied.

  Each ended with "No migrations to apply" and the same 27 tables.

- **Probes** in [§4.6](#46-verify-preview) were run against a local game
  Worker: `/health` 200, `/queue/ws` without upgrade 426, with a foreign
  `Origin` 403, with the allowed `Origin` 101, `/ops/unsaved` without token 401.
- **Apple client-secret snippet** in [§4.3](#43-secrets) was tested with a
  throwaway P-256 key: it produces an ES256 JWT that verifies against the
  key, with the expected header and claims.
- **Worker tests**: the ~100 lines of `RoomCoordinator … does not define a
webSocketClose() method` came from our own test harness, which hosted the
  queue's sockets on a `RoomCoordinator`. Fixed in `f5dbf7f`; zero such errors
  since.
- **Not run by an agent: `wrangler deploy --dry-run`.** The shared Claude
  settings deny every `wrangler deploy` command, dry runs included. The
  founder runs all four dry runs in [§3.1](#31-dry-runs-first-before-any-deploy)
  before anything else.
- **Apple association file without D1**: `/.well-known/apple-app-site-association`
  used to run through the session hook, so a D1 failure returned 500 for it.
  The hook now skips both association files (covered by
  `web/src/hooks.server.test.ts`). The fix ships with the web deploy.

## 3. Before you start

1. Use a clean checkout of the release commit, with Node from `.nvmrc`:

   ```bash
   git status
   git log --oneline -1
   pnpm install --frozen-lockfile
   pnpm check
   ```

   `pnpm check` runs the timing-sensitive Worker tests. On a heavily loaded
   machine they can time out; re-run them on a quiet machine before deciding a
   failure is real.

2. Log in and export the account id in the shell you will deploy from:

   ```bash
   pnpm --filter @shaxda/worker exec wrangler login
   export CLOUDFLARE_ACCOUNT_ID="<cloudflare-account-id>"
   pnpm --filter @shaxda/worker exec wrangler whoami
   ```

3. Have these ready: the Apple `.p8` key file (from your password manager, saved
   to a temporary file outside the repository), and a password-manager entry for
   each new `MATCH_OPS_TOKEN`.

### 3.1 Dry runs (first, before any deploy)

Run all four before touching preview or production. A dry run bundles the
Worker and reads its config; nothing is uploaded, no migration or secret is
checked, and nothing changes in Cloudflare. Every dry run must end with this
line and no error above it:

```text
--dry-run: exiting now.
```

**Game Worker, preview and production:**

```bash
pnpm --filter @shaxda/worker exec wrangler deploy --config wrangler.preview.toml --dry-run --outdir /tmp/shaxda-dry/worker-preview
pnpm --filter @shaxda/worker exec wrangler deploy --config wrangler.production.toml --dry-run --outdir /tmp/shaxda-dry/worker-production
```

Expect, for each, a `Total Upload: … KiB / gzip: … KiB` line, then "Your
Worker has access to the following bindings:" and a table with:

| Binding                                          | Resource             | Preview                                            | Production                     |
| ------------------------------------------------ | -------------------- | -------------------------------------------------- | ------------------------------ |
| `MATCH_ROOM`, `MATCH_COORDINATOR`, `MATCH_QUEUE` | Durable Object       | `MatchRoom`, `RoomCoordinator`, `MatchmakingQueue` | same                           |
| `DB`                                             | D1 Database          | `shaxda-db-preview`                                | `shaxda-db`                    |
| `RATINGS`                                        | Worker               | `shaxda-web-preview#RatingsEntrypoint`             | `shaxda-web#RatingsEntrypoint` |
| `MATCH_OPS_RATE_LIMIT`                           | Rate Limit           | `1002`, 20 per 60 s                                | same                           |
| `QUICK_MATCH_ENABLED`                            | Environment Variable | `"false"`                                          | `"false"`                      |
| `RATED_PLAY_ENABLED`                             | Environment Variable | `"true"`                                           | `"false"`                      |
| `ANALYTICS_ENABLED`                              | Environment Variable | `"true"`                                           | `"true"`                       |
| `ALLOWED_ORIGIN`                                 | Environment Variable | `"https://shaxda-web-preview.shaxda.workers.dev"`  | `"https://shaxda.app"`         |

**Web Worker, preview and production.** The web Worker is the SvelteKit build,
so each dry run needs a build with that environment's values. Put the preview
values from [§4.5](#45-deploy-the-web-worker) in `web/.env.production`, then:

```bash
SHAXDA_REQUIRE_PUBLIC_ENV=1 pnpm --filter @shaxda/web build
pnpm check:bundle
pnpm --filter @shaxda/web exec wrangler deploy --config wrangler.preview.jsonc --dry-run --outdir /tmp/shaxda-dry/web-preview
```

Then put the production values from [§5.4](#54-production-build-values) in
`web/.env.production` and run:

```bash
SHAXDA_REQUIRE_PUBLIC_ENV=1 pnpm --filter @shaxda/web build
pnpm check:bundle
pnpm --filter @shaxda/web exec wrangler deploy --dry-run --outdir /tmp/shaxda-dry/web-production
```

Expect `pnpm check:bundle` to finish without an error, and each dry run to
list:

| Binding                                      | Resource             | Preview                                           | Production             |
| -------------------------------------------- | -------------------- | ------------------------------------------------- | ---------------------- |
| `DB`                                         | D1 Database          | `shaxda-db-preview`                               | `shaxda-db`            |
| `ANALYTICS_RATE_LIMIT`                       | Rate Limit           | `1802`, 120 per 60 s                              | `1801`, 120 per 60 s   |
| `ASSETS`                                     | Assets               | yes                                               | yes                    |
| `QUICK_MATCH_ENABLED`, `PROGRESSION_ENABLED` | Environment Variable | `"false"`                                         | `"false"`              |
| `ANALYTICS_ENABLED`                          | Environment Variable | `"true"`                                          | `"true"`               |
| `AUTH_BASE_URL`                              | Environment Variable | `"https://shaxda-web-preview.shaxda.workers.dev"` | `"https://shaxda.app"` |
| `GOOGLE_NATIVE_AUDIENCES`                    | Environment Variable | `"438013044678-4kn2…"`                            | same                   |

These are the tracked values. Preview turns quick match and progression on
with `--var` at deploy time ([§4.4](#44-deploy-the-game-worker),
[§4.5](#45-deploy-the-web-worker)).

If any dry run fails, stop: do not deploy anything, and send the error to the
integrator.

### 3.2 Apple sign-in client secret

**What the web Worker reads.** Exactly one secret, `APPLE_CLIENT_SECRET`, in
`web/src/lib/server/auth/options.ts` (the Better Auth Apple provider) and
`web/src/routes/auth/native/apple/+server.ts` (Apple sign-in on Android). The
game Worker reads nothing from Apple. When the secret is missing, the Apple
provider is not registered and Apple sign-in fails on iOS and Android.

**What Better Auth expects.** The Apple provider's `clientSecret` is a
pre-generated JWT. Better Auth does not build it from the key pieces, and the
code has no setting for them, so the `.p8` key never goes to Cloudflare. The JWT
is signed with the `.p8` key (ES256) and carries:

| Field              | Value                                               |
| ------------------ | --------------------------------------------------- |
| header `kid`       | Key ID `6W95UYN6FC`                                 |
| claim `iss`        | Team ID `42SV97WV96`                                |
| claim `sub`        | Services ID `app.shaxda.play.signin`                |
| claim `aud`        | `https://appleid.apple.com`                         |
| claims `iat`/`exp` | now, and at most six months later (Apple's maximum) |

The Services ID and the bundle id `app.shaxda.play` are already in the code.
You hold the `.p8` file. Never paste its contents into a chat, an issue, a
commit or a tracked file; the command below reads the file itself.

**Generate and set it, preview first.** In the shell you deploy from, point
`P8` at your temporary copy of the key and define the generator. It writes a
JWT valid for 170 days to standard output:

```bash
P8="$HOME/Desktop/AuthKey_6W95UYN6FC.p8"
apple_jwt() {
  node -e '
  const fs=require("fs"),c=require("crypto");
  const [p8,team,kid,sub]=process.argv.slice(1);
  const b=(o)=>Buffer.from(JSON.stringify(o)).toString("base64url");
  const now=Math.floor(Date.now()/1000);
  const h=b({alg:"ES256",kid}),q=b({iss:team,iat:now,exp:now+170*86400,aud:"https://appleid.apple.com",sub});
  const s=c.sign("sha256",Buffer.from(h+"."+q),{key:fs.readFileSync(p8),dsaEncoding:"ieee-p1363"}).toString("base64url");
  process.stdout.write(h+"."+q+"."+s);
  ' "$P8" 42SV97WV96 6W95UYN6FC app.shaxda.play.signin
}
```

Preview ([§4.3](#43-secrets)):

```bash
apple_jwt | pnpm --filter @shaxda/web exec wrangler secret put APPLE_CLIENT_SECRET --config wrangler.preview.jsonc
```

Production ([§5.3](#53-secrets)), only after the preview checks pass:

```bash
apple_jwt | pnpm --filter @shaxda/web exec wrangler secret put APPLE_CLIENT_SECRET
```

The JWT goes straight from the generator to Wrangler and is never shown.
Delete the temporary key copy once both are set.

**Check it.** `wrangler secret list` must show `APPLE_CLIENT_SECRET`. Once the
web Worker with this release is live, this probe prints `302` and an
`https://appleid.apple.com/auth/authorize?…` address when the provider is
registered, or `302 shaxda://auth?error=failed` when the secret is missing
(`W` is the web origin, as in [§4.6](#46-verify-preview)):

```bash
curl -s -o /dev/null -w '%{http_code} %{redirect_url}\n' "$W/auth/native/apple?challenge=abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQ"
```

The probe proves the provider is registered, not that Apple accepts the JWT.
Apple checks the JWT only when a sign-in completes through the website, which
is how Android signs in with Apple, so a completed Apple sign-in on Android
([§5.7](#57-verify-production)) is the real test.

**Rotate it.** Renew it together with `APPLE_NATIVE_CLIENT_SECRET` at five
months, as [§7.2](#72-renew-the-apple-client-secrets) says. To rotate, define
`apple_jwt` again with the same key and rerun both `wrangler secret put` lines,
preview then production. No redeploy is needed: `wrangler secret put`
publishes a new version, and the old JWT stops being used at once. If the
JWT expires, Apple sign-in on Android fails until it is renewed; iOS
sign-in, which sends Apple's ID token directly, keeps working.

If the `.p8` key is lost or revoked, create a new key with Sign in with Apple
enabled in the Apple Developer account, replace the Key ID (`6W95UYN6FC`) in
the generator, the file name and `docs/mobile/sign-in-setup.md`, and set the
secret again for both environments.

## 4. Preview

Order: capture rollback targets → D1 migrations → secrets → game Worker → web
Worker → verify. Rated play is on in the preview config. Quick match and
progression are switched on with `--var` at deploy time, which overrides the
tracked `"false"` for that deploy only; a later plain `pnpm deploy:preview:*`
puts them back to `"false"`.

### 4.1 Capture rollback targets

```bash
pnpm --filter @shaxda/worker exec wrangler deployments list --config wrangler.preview.toml
pnpm --filter @shaxda/web exec wrangler deployments list --config wrangler.preview.jsonc
pnpm --filter @shaxda/web exec wrangler d1 time-travel info shaxda-db-preview --config wrangler.preview.jsonc
```

Write down the current version id of each Worker and the D1 bookmark.

### 4.2 Apply D1 migrations

```bash
pnpm --filter @shaxda/web exec wrangler d1 migrations list shaxda-db-preview --config wrangler.preview.jsonc --remote
```

Expect exactly two pending files, `0012_player_cosmetic.sql` and
`0014_session_purge.sql`. If the list shows anything else, stop and ask:
preview is not in the recorded state.

```bash
pnpm --filter @shaxda/web exec wrangler d1 migrations apply shaxda-db-preview --config wrangler.preview.jsonc --remote
```

Answer `y` at the prompt. Expect a ✅ for `0012_player_cosmetic.sql` and for
`0014_session_purge.sql`.

### 4.3 Secrets

List what each preview Worker has:

```bash
pnpm --filter @shaxda/worker exec wrangler secret list --config wrangler.preview.toml
pnpm --filter @shaxda/web exec wrangler secret list --config wrangler.preview.jsonc
```

Game Worker should have `TURNSTILE_SECRET`, `ONLINE_IDENTITY_SECRET` and
`MATCH_OPS_TOKEN`. Web should have `BETTER_AUTH_SECRET`, `GOOGLE_CLIENT_ID`,
`GOOGLE_CLIENT_SECRET`, `ONLINE_IDENTITY_SECRET`, `ANALYTICS_SALT` and
`ADMIN_USER_IDS`. Add only what is missing:

- `MATCH_OPS_TOKEN` (game), if missing. Copy a new token, save it in your
  password manager as "Shaxda MATCH_OPS_TOKEN preview", then set it:

  ```bash
  openssl rand -hex 32 | tr -d '\n' | pbcopy
  pbpaste | pnpm --filter @shaxda/worker exec wrangler secret put MATCH_OPS_TOKEN --config wrangler.preview.toml
  ```

- `ANALYTICS_SALT` (web), if missing. Nobody needs to see it:

  ```bash
  openssl rand -base64 48 | tr -d '\n' | pnpm --filter @shaxda/web exec wrangler secret put ANALYTICS_SALT --config wrangler.preview.jsonc
  ```

- `APPLE_CLIENT_SECRET` (web), new: the preview command in
  [§3.2](#32-apple-sign-in-client-secret), then the calendar reminder.
- `APPLE_NATIVE_CLIENT_SECRET` (web), new: the same preview command in
  [§3.2](#32-apple-sign-in-client-secret), with `app.shaxda.play` as the last
  argument and `APPLE_NATIVE_CLIENT_SECRET` as the secret name. The server uses
  it to exchange the iPhone app's Apple code and to revoke iPhone tokens when
  an account is deleted ([`auth-flow.md` §2.2–2.3](../mobile/auth-flow.md#22-apple-token-grant-ios)).
  One calendar reminder at five months covers both secrets
  ([§7.2](#72-renew-the-apple-client-secrets)).

Each `wrangler secret put` publishes a new version of the code that is
currently deployed. That is harmless here.

### 4.4 Deploy the game Worker

```bash
pnpm --filter @shaxda/worker exec wrangler deploy --config wrangler.preview.toml --var QUICK_MATCH_ENABLED:true
```

Check the output:

- the binding list shows `RATED_PLAY_ENABLED: "true"`,
  `QUICK_MATCH_ENABLED: "true"`, `ANALYTICS_ENABLED: "true"` and
  `MATCH_QUEUE (MatchmakingQueue)`;
- the migration line reports `v3` applied;
- the reported URL is `https://shaxda-worker-preview.shaxda.workers.dev`.

```bash
curl -sS https://shaxda-worker-preview.shaxda.workers.dev/health
```

Expect `{"ok":true,"service":"shaxda"}`. Cloudflare error 1042 for the first
few seconds is workers.dev propagation; retry after ten seconds.

### 4.5 Deploy the web Worker

Write the preview values into `web/.env.production` (the file is untracked;
open it in your editor and replace its contents):

```bash
PUBLIC_SITE_ORIGIN=https://shaxda-web-preview.shaxda.workers.dev
PUBLIC_WORKER_ORIGIN=https://shaxda-worker-preview.shaxda.workers.dev
PUBLIC_TURNSTILE_SITE_KEY=1x00000000000000000000AA
PUBLIC_CF_BEACON_TOKEN=
PUBLIC_MOBILE_LANDING=
PUBLIC_APP_STORE_ID=
PUBLIC_ANDROID_APP_LINKS_SHA256=
```

Rebuild (the last dry run in [§3.1](#31-dry-runs-first-before-any-deploy) left
a production build in place), check the bundle, then deploy with the preview
flags on:

```bash
SHAXDA_REQUIRE_PUBLIC_ENV=1 pnpm --filter @shaxda/web build
pnpm check:bundle
pnpm --filter @shaxda/web exec wrangler deploy --config wrangler.preview.jsonc --var QUICK_MATCH_ENABLED:true PROGRESSION_ENABLED:true
```

Check the output lists `QUICK_MATCH_ENABLED: "true"`,
`PROGRESSION_ENABLED: "true"`, `ANALYTICS_ENABLED: "true"`, the `DB` binding,
`ANALYTICS_RATE_LIMIT`, and the `* * * * *` schedule.

If the asset upload fails with HTTP 500 and code `-1`, that is the Cloudflare
fault recorded in `v11a-a2-release-verification.md`. Retry later; nothing in
the repository causes it.

### 4.6 Verify preview

Set two shell variables for the checks:

```bash
W=https://shaxda-web-preview.shaxda.workers.dev
G=https://shaxda-worker-preview.shaxda.workers.dev
```

**HTTP checks.** Each line prints the status code first:

```bash
curl -sS -w ' %{http_code}\n' $G/health
curl -sS -o /dev/null -w '%{http_code} /api/v1/me (expect 401)\n' $W/api/v1/me
curl -sS -o /dev/null -w '%{http_code} /api/v1/leaderboard (expect 200)\n' $W/api/v1/leaderboard
curl -sS -o /dev/null -w '%{http_code} /api/v1/leaderboard/points (expect 200)\n' "$W/api/v1/leaderboard/points?period=week"
curl -sS -o /dev/null -w '%{http_code} /api/v1/players/unknown (expect 404)\n' $W/api/v1/players/zz-no-such-player
curl -sS -o /dev/null -w '%{http_code} /api/auth/get-session (expect 200)\n' $W/api/auth/get-session
curl -sS -w ' %{http_code}\n' $W/.well-known/apple-app-site-association
curl -sS -w ' %{http_code}\n' $W/.well-known/assetlinks.json
```

The association file must be JSON with `"appIDs":["42SV97WV96.app.shaxda.play"]`.
Run the Apple provider probe from [§3.2](#32-apple-sign-in-client-secret) too.
`assetlinks.json` returns `[]` while `PUBLIC_ANDROID_APP_LINKS_SHA256` is
empty.

**Queue socket.** The first must print 426, the second 403, the third 101:

```bash
curl -s -o /dev/null -w '%{http_code}\n' $G/queue/ws
curl -s -o /dev/null -w '%{http_code}\n' --max-time 5 -H 'Connection: Upgrade' -H 'Upgrade: websocket' -H 'Sec-WebSocket-Version: 13' -H 'Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==' -H 'Origin: https://example.com' $G/queue/ws
curl -s -o /dev/null -w '%{http_code}\n' --max-time 5 -H 'Connection: Upgrade' -H 'Upgrade: websocket' -H 'Sec-WebSocket-Version: 13' -H 'Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==' -H "Origin: $W" $G/queue/ws
```

**Match ops.** With the preview token from your password manager:

```bash
curl -s -o /dev/null -w '%{http_code} (expect 401)\n' $G/ops/unsaved
MATCH_OPS_TOKEN='<paste from password manager>' pnpm match:ops -- list-unsaved --database preview
```

**App on preview.** Point a dev client at preview. In `mobile/`, start Metro
with the preview origins (`--clear` drops values inlined by an earlier run):

```bash
cd mobile && EXPO_PUBLIC_WEB_ORIGIN=https://shaxda-web-preview.shaxda.workers.dev EXPO_PUBLIC_SITE_ORIGIN=https://shaxda-web-preview.shaxda.workers.dev EXPO_PUBLIC_GAME_ORIGIN=https://shaxda-worker-preview.shaxda.workers.dev EXPO_PUBLIC_TURNSTILE_SITE_KEY=1x00000000000000000000AA pnpm exec expo start --dev-client --clear
```

Then, on the dev builds:

- [ ] Google sign-in on Android and on iOS completes and lands on Adiga.
- [ ] Apple sign-in on iOS completes. (Apple on Android goes through the
      website and Apple only accepts the registered return URL
      `https://shaxda.app/api/auth/callback/apple`, so test it on production
      unless you also add the preview callback URL to the Services ID.)
- [ ] A new account picks a username; Adiga shows it; history and the profile
      open.
- [ ] Guest invite: create, join from the second device, play, reconnect.
- [ ] Rated invite between two complete accounts: both consent, finish, the
      result appears in both histories and opens publicly.
- [ ] Quick match on two real devices with two complete accounts: they find
      each other, play a rated game that saves; cancel works; one device
      leaving after `matched` lets the other search again (K1 §10 preview row).
- [ ] Equip a board and stones; they show in the next game.
- [ ] Account deletion request and cancel from the app.

**Ratings and analytics.** After the rated games:

```bash
pnpm rating:admin -- check-consistency --database preview
```

Expect zero drift. Open `$W/admin/stats` signed in as an allowlisted account
and confirm the quick-match counters moved.

**Logs.** While doing the app checks, watch both Workers in two terminals and
look for repeated exceptions:

```bash
pnpm --filter @shaxda/worker exec wrangler tail --config wrangler.preview.toml
pnpm --filter @shaxda/web exec wrangler tail --config wrangler.preview.jsonc
```

Record the date, both version ids and the results in
`docs/ops/v11a-a2-release-verification.md` or the V2 verification register
before starting production.

## 5. Production

Same order as preview. Production deploys with the tracked flags
(`RATED_PLAY_ENABLED`, `QUICK_MATCH_ENABLED` and `PROGRESSION_ENABLED` all
`"false"`); turning them on is [§6](#6-turning-features-on-in-production).

### 5.1 Capture rollback targets

```bash
pnpm --filter @shaxda/worker exec wrangler deployments list --config wrangler.production.toml
pnpm --filter @shaxda/web exec wrangler deployments list
pnpm --filter @shaxda/web exec wrangler d1 time-travel info shaxda-db
```

The A2 record names `shaxda-worker` `8e51f9a4-…` and `shaxda-web`
`9ad0eade-…` as the live versions; the list should agree. Write down both and
the D1 bookmark.

### 5.2 Apply D1 migrations

```bash
pnpm --filter @shaxda/web exec wrangler d1 migrations list shaxda-db --remote
```

Expect seven pending files: `0001_analytics.sql`, `0002_match_ledger.sql`,
`0003_ratings.sql`, `0004_rating_integrity.sql`, `0005_account_deletion.sql`,
`0012_player_cosmetic.sql`, `0014_session_purge.sql`. Anything else: stop and
ask.

```bash
pnpm --filter @shaxda/web exec wrangler d1 migrations apply shaxda-db --remote
```

Expect a ✅ for each of the seven. `shaxda.app` keeps serving throughout.

### 5.3 Secrets

```bash
pnpm --filter @shaxda/worker exec wrangler secret list --config wrangler.production.toml
pnpm --filter @shaxda/web exec wrangler secret list
```

Expect game: `TURNSTILE_SECRET`, `ONLINE_IDENTITY_SECRET`. Web:
`BETTER_AUTH_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`,
`ONLINE_IDENTITY_SECRET`. Leave those alone. Add:

```bash
openssl rand -hex 32 | tr -d '\n' | pbcopy
```

Save it in your password manager as "Shaxda MATCH_OPS_TOKEN production", then:

```bash
pbpaste | pnpm --filter @shaxda/worker exec wrangler secret put MATCH_OPS_TOKEN --config wrangler.production.toml
openssl rand -base64 48 | tr -d '\n' | pnpm --filter @shaxda/web exec wrangler secret put ANALYTICS_SALT
```

`APPLE_CLIENT_SECRET`: the production command in
[§3.2](#32-apple-sign-in-client-secret) (no `--config`, so it targets
`shaxda-web`). `APPLE_NATIVE_CLIENT_SECRET`: the same
command with `app.shaxda.play` as the last argument and
`wrangler secret put APPLE_NATIVE_CLIENT_SECRET` at the end.

`ADMIN_USER_IDS` (optional): find your production user id, then set it:

```bash
pnpm --filter @shaxda/web exec wrangler d1 execute shaxda-db --remote --command "SELECT id FROM user WHERE username = '<your-username>'"
pnpm --filter @shaxda/web exec wrangler secret put ADMIN_USER_IDS
```

Paste the id at the prompt. If you have no production account yet, skip this;
`/admin/stats` returns 403 until it is set.

### 5.4 Production build values

Write the production values into `web/.env.production` (the same values the
production dry run in [§3.1](#31-dry-runs-first-before-any-deploy) used):

```bash
PUBLIC_SITE_ORIGIN=https://shaxda.app
PUBLIC_WORKER_ORIGIN=https://shaxda.app
PUBLIC_TURNSTILE_SITE_KEY=<production-site-key>
PUBLIC_CF_BEACON_TOKEN=<web-analytics-token-or-empty>
PUBLIC_MOBILE_LANDING=
PUBLIC_APP_STORE_ID=
PUBLIC_ANDROID_APP_LINKS_SHA256=
```

`PUBLIC_ANDROID_APP_LINKS_SHA256` stays empty only until the first Play upload.
Filling it is required before the Android release:
[§7.1](#71-android-app-links-required-after-the-first-play-upload).
`pnpm deploy:web` builds from this file in [§5.6](#56-deploy-the-web-worker).

### 5.5 Deploy the game Worker

```bash
pnpm deploy:worker
```

Check the output shows `v3` applied, the four `shaxda.app` routes, and the
three flags as in [§1.5](#15-variables-and-flags). From here on the game
Worker cannot roll back to the August version.

```bash
curl -sS https://shaxda.app/health
curl -s -o /dev/null -w '%{http_code} /queue/ws (expect 426)\n' https://shaxda.app/queue/ws
curl -s -o /dev/null -w '%{http_code} /ops/unsaved (expect 401)\n' https://shaxda.app/ops/unsaved
```

The live August web Worker keeps working with the new game Worker. Until the
web deploy, the game Worker's rating hint to `shaxda-web` fails quietly; the
web cron picks up any saved match once it is live. Go straight on to the web
deploy.

### 5.6 Deploy the web Worker

```bash
pnpm deploy:web
```

The script rebuilds with `web/.env.production`, enforces the HTTPS origins,
runs the bundle check and publishes. Right after it, a route that was a 404
under August (for example `/history`) can return a cached 404 once; it clears
on its own.

### 5.7 Verify production

Run every check from [§4.6](#46-verify-preview) with:

```bash
W=https://shaxda.app
G=https://shaxda.app
```

With production flags off, expect these differences:

- the queue socket still upgrades (101), but the app's quick-match entry is
  hidden and a join gets `queueDisabled`;
- rated invites are refused (`ratedPlayDisabled`), invites save friendly;
- progression shows Heerka 1 defaults.

Also check, on `https://shaxda.app` in a browser, the open A2 rows in
`v11a-a2-release-verification.md` (Google sign-in, registration, guest and
registered rooms, reconnect, presence privacy) and the
[launch runbook smoke test](launch-runbook.md#7-production-smoke-test).
Point a dev client at production (the four `EXPO_PUBLIC_*` origins all
`https://shaxda.app`, the production Turnstile site key) for the app checks,
including Apple sign-in on Android.

Then check the ledger and the Apple association file from Apple's CDN, which
can lag the origin by a day:

```bash
MATCH_OPS_TOKEN='<paste from password manager>' pnpm match:ops -- list-unsaved --database production
curl -sS https://app-site-association.cdn-apple.com/a/v1/shaxda.app
```

## 6. Turning features on in production

Each switch is a tracked config change, so a later plain deploy keeps it. Ask
the integrator for one commit per switch, then deploy the Worker it names.
`--var` on a production deploy works in an emergency, but the next plain deploy
undoes it.

1. **Rated play**: when the preview checks pass and you accept R2's enabling
   gate. Commit `RATED_PLAY_ENABLED = "true"` in
   `worker/wrangler.production.toml`; `pnpm deploy:worker`.
2. **Progression**: when store builds reach testers. Commit
   `PROGRESSION_ENABLED: "true"` in `web/wrangler.jsonc`; `pnpm deploy:web`.
3. **Quick match**: at the scheduled beta play window, after rated play is on.
   Game first: commit `QUICK_MATCH_ENABLED = "true"` in
   `worker/wrangler.production.toml`, `pnpm deploy:worker`; then the same in
   `web/wrangler.jsonc`, `pnpm deploy:web`.

Kill switches run in reverse: quick match web off then game off; rated play
off refuses new consent while recorded consent stands; progression off shows
defaults. Local and guest play survive all of them.

## 7. Values that arrive later

| When                                   | Value                                              | Where it goes                                                                          | Redeploy                                                                                                                 |
| -------------------------------------- | -------------------------------------------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| After the first Play upload            | **App-signing key SHA-256** (required)             | `PUBLIC_ANDROID_APP_LINKS_SHA256` in `web/.env.production`                             | `pnpm deploy:web`: see [§7.1](#71-android-app-links-required-after-the-first-play-upload)                                |
| After the first Play upload            | App-signing key **SHA-1**                          | a new Google Cloud Android client, `Shaxda Android (Play)` (`sign-in-setup.md` step 4) | none: `GOOGLE_NATIVE_AUDIENCES` does not change                                                                          |
| After the App Store Connect app record | **Apple ID** (numeric, App Information → Apple ID) | `PUBLIC_APP_STORE_ID` in `web/.env.production`                                         | `pnpm deploy:web`. Inert until `PUBLIC_MOBILE_LANDING=true`. Optionally also the iOS Google client's App Store ID field. |
| Both stores public (launch gate)       | `PUBLIC_MOBILE_LANDING=true`                       | `web/.env.production`                                                                  | `pnpm deploy:web`                                                                                                        |

The Apple association file needs nothing from the App Store record; it is
already served after [§5.6](#56-deploy-the-web-worker).

### 7.1 Android app links (required after the first Play upload)

Until this is done, `https://shaxda.app/.well-known/assetlinks.json` serves `[]`,
Android does not verify the domain, and shared `shaxda.app` links (invites,
matches, profiles) open in the browser instead of the app. Do it before the
Android release goes beyond internal testing.

1. Play Console → the Shaxda app → Test and release → App integrity → App
   signing. Copy the **App signing key certificate** SHA-256 (32 pairs,
   `AB:CD:…`). Not the SHA-1, and not the upload key, unless you also install
   EAS-signed builds directly on phones; then add the upload key's SHA-256
   after a comma.
2. In `web/.env.production`, with the rest of the production values from
   [§5.4](#54-production-build-values), set:

   ```bash
   PUBLIC_ANDROID_APP_LINKS_SHA256=<app-signing-sha256>
   ```

   The file is prerendered from this value, so the build fails if it is not
   32 pairs.

3. Redeploy the web Worker. The game Worker does not change:

   ```bash
   pnpm deploy:web
   ```

4. Verify. The first must print a JSON array with `"package_name":"app.shaxda.play"`
   and your fingerprint, not `[]`; the second must show
   `content-type: application/json`; the third is Google's own reading of the
   file and must list the same statement:

   ```bash
   curl -sS https://shaxda.app/.well-known/assetlinks.json
   curl -sSI https://shaxda.app/.well-known/assetlinks.json | grep -i content-type
   curl -sS 'https://digitalassetlinks.googleapis.com/v1/statements:list?source.web.site=https://shaxda.app&relation=delegate_permission/common.handle_all_urls'
   ```

5. On a phone with the Play build installed (USB debugging on):

   ```bash
   adb shell pm verify-app-links --re-verify app.shaxda.play
   adb shell pm get-app-links app.shaxda.play
   ```

   Expect `shaxda.app: verified`. Then open an invite link from a chat app:
   it must open Shaxda, not the browser.

Preview stays empty: the app's links name `shaxda.app` only.

### 7.2 Renew the Apple client secrets

There are two client-secret JWTs, both made with the commands in
[§3.2](#32-apple-sign-in-client-secret): `APPLE_CLIENT_SECRET` (`sub` =
`app.shaxda.play.signin`) and `APPLE_NATIVE_CLIENT_SECRET` (`sub` =
`app.shaxda.play`).

**Renewal rule.** Each JWT is valid for at most six months (the command mints
170 days). Renew both together, for preview and production, when the calendar
reminder fires at **five months**, then set the next reminder five months out.
`/admin/stats` shows the days left for each and warns under 30 days. No
redeploy is needed; `wrangler secret put` publishes it.

- An expired `APPLE_CLIENT_SECRET` breaks Apple sign-in through the website:
  Android, and the website itself.
- An expired `APPLE_NATIVE_CLIENT_SECRET` breaks no sign-in. iPhone accounts
  stop storing a token, and deletions stop revoking iPhone tokens. Those users
  still see the manual-revoke line.

**Later (option B).** The Worker could sign short-lived client secrets itself
from the `.p8` (stored as one secret, with the key id and team id as plain
variables), so nothing needs renewing. That changes how the existing Apple
secret is set, so it is a follow-up and not part of this release.

## 8. Rollback

Before rolling back the game Worker, check nothing is waiting to be saved:

```bash
MATCH_OPS_TOKEN='<paste>' pnpm match:ops -- list-unsaved --database production
```

| Part                    | How to undo                                                                                                                                                                            |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A flag                  | Revert the flag commit and deploy that Worker, or deploy with `--var NAME:false` and follow up with the commit.                                                                        |
| Web Worker              | `pnpm --filter @shaxda/web exec wrangler rollback <version-id>` (preview: add `--config wrangler.preview.jsonc`). Works back to the August version: the new tables are simply unused.  |
| Game Worker, after `v3` | Cannot roll back to a version from before `v3`. Roll back to a later version (`wrangler rollback <version-id> --config wrangler.production.toml`), or turn flags off, or deploy a fix. |
| D1 migrations           | Leave them. They are additive and both older builds ignore them.                                                                                                                       |
| D1 data                 | Only for corruption, and only as a deliberate decision: see [§8.1](#81-restoring-d1-data).                                                                                             |

Never rename a Worker, edit or delete a migration tag, rename a Durable Object
class, delete a Worker or remove the zone as part of a rollback.

### 8.1 Restoring D1 data

A Time Travel restore replaces the whole database and loses every write after
the bookmark: saved matches, rating events, new accounts. A plain restore would
also bring back accounts that were deleted after the bookmark, which A3 forbids
(`docs/specs/a3-account-deletion.md`). So never run `wrangler d1 time-travel
restore` by itself. `pnpm account:ops` exports the deletion state, restores and
then re-applies every deletion in one run.

Rehearse on preview first: the same commands with `--database preview` and
`--confirm-database shaxda-db-preview`.

1. Pick the bookmark for the time you want:

   ```bash
   pnpm --filter @shaxda/web exec wrangler d1 time-travel info shaxda-db --timestamp <ISO-8601-time>
   ```

2. Write down the deletion counts before the restore:

   ```bash
   pnpm account:ops -- counts --database production
   ```

3. Immediately before the restore, export the current deletion state. The file
   holds user ids: keep it outside the repository. The script writes it
   readable by you only and refuses to overwrite an existing file:

   ```bash
   pnpm account:ops -- export-deletions --database production --file "$HOME/shaxda-deletions-production.json"
   ```

   Restore straight after. The replay treats this export as the truth, so a
   deletion requested between the export and the restore would be undone.

4. Restore and replay in one command:

   ```bash
   pnpm account:ops -- replay-deletions --database production --file "$HOME/shaxda-deletions-production.json" --time-travel <bookmark> --confirm-database shaxda-db
   ```

   Expect a line like `{"exported":…,"restored":…,"absent":…}`. The replay
   finalizes again every account that was final (sessions, provider links and
   cosmetics deleted, placeholder name and email), keeps each pending
   account's due time and removes its sessions from before the request, and
   writes a placeholder for a deleted account the restored copy never had.
   It deletes the export file when it succeeds.

5. Check that `pending` and `final` match step 2:

   ```bash
   pnpm account:ops -- counts --database production
   ```

   Then open one final account's match page and confirm it shows no name.

## 9. Conflicts and loose ends

`docs/ops/launch-runbook.md` had five stale points: the preview Worker names,
the preview origin rule, the game Worker routes, rollback across `v3`, and the
extra `PUBLIC_*` build values. They were corrected on 2026-12-08 to match this
runbook. Both follow the same order: game Worker before web Worker, secrets
before the deploy that needs them, migrations through the web config.

Elsewhere:

- `worker/wrangler.preview.toml` now commits `RATED_PLAY_ENABLED = "true"`,
  as R2 §10 says. Quick match stays `"false"` in the preview configs until it
  is enabled (K1 §10), so [§4.4](#44-deploy-the-game-worker) and
  [§4.5](#45-deploy-the-web-worker) turn it and progression on with `--var`
  for the checks.
- Preview and production game Workers share rate-limit namespace `1002`, so
  `/ops/*` requests to either count against one limit. Harmless at 20 per
  minute; give preview its own id if it ever matters.
- Agents could not run `wrangler deploy --dry-run` (denied by
  `.claude/settings.json`). The founder's dry runs in
  [§3.1](#31-dry-runs-first-before-any-deploy) are the first ones on this
  commit.

### Email deletion requests

The privacy policy offers hi@shaxda.app to anyone who cannot delete their
account in the app or on the web. The operator verifies that the sender's
address matches the account email (for Apple accounts this may be the private
relay address). Never act on an id or username the sender supplies without
that match. Then record the request with `pnpm account:ops`. It finds the
account by email or username, prints the username and a masked email, and
records nothing without `--confirm`:

```bash
pnpm account:ops -- request-deletion --database production --email "<sender address>"
pnpm account:ops -- request-deletion --database production --email "<sender address>" --confirm --confirm-database shaxda-db
```

It calls the same query as the app, so the account gets the same 7-day cancel
window and due date. It refuses when no account or more than one matches, or
when a deletion is already pending or done. Reply to the sender with the due
date. Handle each request within 30 days.

### Known gaps

- **Expired sign-in data was never purged; the purge ships in this
  release.** Better Auth deletes an expired `session` row only when its token
  comes back, so a device that never returns left its row, with the IP
  address (`cf-connecting-ip`) and user agent, until the account was deleted.
  Abandoned sign-in state rows in `verification` stayed the same way.

  The nightly `auth.purge` job (`packages/db/src/jobs/authPurge.ts`, run from
  `web/src/worker/scheduled.ts` beside `a3.finalize` with the same job lease)
  now deletes `session` and `verification` rows whose `expires_at` has
  passed. It deletes at most 500 rows per table per statement and 20 batches
  per run; anything left over goes on the next minute's tick, and the job
  counts as done for the day only once both tables are empty of expired
  rows. It logs only counts, under `authPurge`. Migration
  `0014_session_purge.sql` indexes `expires_at` on both tables so no batch
  scans a table.

  The first run after `0014` is applied clears the backlog. An expired row
  now lasts until the next run after 00:15 UTC, so at most about a day past
  its expiry. The data summary
  (`docs/mobile/release/paperwork/legal/data-collection-summary.md`) still
  says expired rows are not purged; it needs updating before the store forms
  are filed.

## 10. Later: ads

The founder decided on 2026-12-08 that the app will carry ads. Nothing in this
release changes for that. When the ads milestone starts, expect these
backend and legal pieces:

- **`app-ads.txt`** at `https://shaxda.app/app-ads.txt`, which ad networks
  check against the developer website in both store listings. It is a static
  file in the web Worker, so it needs a web deploy.
- **Privacy policy** (Somali, on the website): name the ad network and the
  data it uses, such as the advertising identifier.
- **Store declarations**: Play's "Contains ads" and Data safety form, and the
  App Store privacy label. If ads are personalised: Apple's App Tracking
  Transparency prompt, and a consent form for users in the EEA and UK.
- **Project rules**: `AGENTS.md`, the PRD and the BRD still forbid ads. They
  must be updated in the first commit of the ads milestone.
