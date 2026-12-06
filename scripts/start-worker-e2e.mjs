// Launches the game Worker for end-to-end runs.
//
// Playwright used to run `pnpm --filter @shaxda/worker dev -- --ip ... --port
// ... --persist-to ...`. pnpm forwards the `--` verbatim, so Wrangler received
// `wrangler dev "--" "--ip" ...` and yargs pushed every flag into `_`: the
// Worker silently listened on its default address and persisted Durable Object
// state to `worker/.wrangler/state`, where nothing ever cleaned it up. This
// spawns Wrangler directly so the flags are actually parsed.

import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { spawnGroup } from "./lib/spawn-group.mjs";
import { resolve } from "node:path";
import {
  cleanE2eStateDirectory,
  repoRoot,
  testResultsRoot,
} from "./lib/e2e-state.mjs";
import { fingerprintTree } from "./lib/fs-tree.mjs";
import { buildWranglerE2eEnv, e2eOrigins } from "./lib/e2e-env.mjs";

export const WORKER_E2E_STATE = "wrangler-e2e";
export const WORKER_DEV_STATE_BASELINE = "dev-state-baseline.worker.json";

const worker = resolve(repoRoot, "worker");
// Call the workspace Wrangler directly. Some pnpm launchers read
// `--env-file` as a Node option and exit before Wrangler starts.
const wrangler = resolve(worker, "node_modules/.bin/wrangler");
const devState = resolve(worker, ".wrangler/state");

// Guarded: `cleanE2eStateDirectory` refuses any path that is not strictly
// inside `test-results/`, so an interrupted or malformed run can never widen
// this into deleting the repository.
const state = cleanE2eStateDirectory(WORKER_E2E_STATE);

// A developer's own `worker/.wrangler/state` may legitimately exist from
// `pnpm dev:worker`. Never delete or rewrite it — record a fingerprint so the
// suite can prove the E2E run left it alone.
mkdirSync(testResultsRoot, { recursive: true });
writeFileSync(
  resolve(testResultsRoot, WORKER_DEV_STATE_BASELINE),
  `${JSON.stringify({ path: devState, ...fingerprintTree(devState) }, null, 2)}\n`,
);

const origins = e2eOrigins();
const env = buildWranglerE2eEnv(process.env);
const envFile = resolve(state, "worker.env");
mkdirSync(state, { recursive: true });
const fixture = readFileSync(resolve(worker, ".env.e2e"), "utf8");
writeFileSync(
  envFile,
  fixture.replace(/^ALLOWED_ORIGIN=.*$/m, `ALLOWED_ORIGIN=${origins.web}`),
);
const migration = spawnSync(
  wrangler,
  [
    "d1",
    "migrations",
    "apply",
    "shaxda-db-e2e",
    "--config",
    "wrangler.e2e.toml",
    "--env-file",
    envFile,
    "--local",
    "--persist-to",
    state,
  ],
  { cwd: worker, stdio: "inherit", env },
);
if (migration.status !== 0) process.exit(migration.status ?? 1);

spawnGroup(
  wrangler,
  [
    "dev",
    "--config",
    "wrangler.e2e.toml",
    "--ip",
    "127.0.0.1",
    "--port",
    new URL(origins.worker).port,
    "--persist-to",
    state,
    // Wrangler only consults `.dev.vars` when no env file is given, so this is
    // what keeps a developer's real `worker/.dev.vars` — a local
    // `ALLOWED_ORIGIN`, a real `TURNSTILE_SECRET` — out of the run.
    "--env-file",
    envFile,
  ],
  {
    cwd: worker,
    stdio: "inherit",
    env,
  },
);

process.stdout.write(`Game Worker E2E state: ${state}\n`);
