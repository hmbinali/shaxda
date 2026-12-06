// Run from web/ with: node --import tsx src/lib/server/auth/maestro/serve.ts
// Only this standalone test process trusts the fixture issuer.
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { sveltekit } from "@sveltejs/kit/vite";
import { createServer } from "vite";
import { z } from "zod";
import { createGoogleFixture } from "./google";

const origin = "http://localhost:5174";
const state = mkdtempSync(join(tmpdir(), "shaxda-maestro-account-"));
const envFile = join(state, "fixture.vars");
writeFileSync(envFile, "AUTH_BASE_URL=" + origin + "\n");
process.on("exit", () => rmSync(state, { recursive: true, force: true }));
Object.assign(process.env, {
  SHAXDA_KIT_OUT_DIR: ".svelte-kit/maestro-account",
  SHAXDA_WRANGLER_CONFIG: "wrangler.e2e.jsonc",
  SHAXDA_WRANGLER_PERSIST: state,
  SHAXDA_WRANGLER_ENV_FILES: envFile,
  CLOUDFLARE_INCLUDE_PROCESS_ENV: "false",
  CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV: "true",
  WRANGLER_SEND_METRICS: "false",
});
// Call the workspace Wrangler directly. Some pnpm launchers read
// `--env-file` as a Node option and exit before Wrangler starts.
const wrangler = fileURLToPath(
  new URL("../../../../../node_modules/.bin/wrangler", import.meta.url),
);
execFileSync(
  wrangler,
  [
    "d1",
    "migrations",
    "apply",
    "shaxda-db-e2e",
    "--local",
    "--config",
    "wrangler.e2e.jsonc",
    "--env-file",
    envFile,
    "--persist-to",
    state,
  ],
  { stdio: ["ignore", "inherit", "inherit"] },
);

const google = createGoogleFixture();
const idTokenResponse = z.strictObject({ token: z.string().min(1) });
const realFetch = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const url = new URL(input instanceof Request ? input.url : String(input));
  if (url.href === "https://www.googleapis.com/oauth2/v3/certs")
    return Response.json(google.jwks);
  if (!["localhost", "127.0.0.1", "[::1]"].includes(url.hostname))
    throw new Error(
      "Unexpected external request in the Maestro account fixture",
    );
  return realFetch(input, init);
};
// Use the web adapter with disposable bindings. Point both Vite and
// SvelteKit's separate env loader at the empty fixture directory.
const { default: config } = await import("../../../../../svelte.config.js");
const server = await createServer({
  configFile: false,
  mode: "test",
  envDir: state,
  server: { host: "127.0.0.1", port: 5174, strictPort: true, hmr: false },
  plugins: [
    sveltekit({
      ...config.kit,
      preprocess: config.preprocess,
      env: { dir: state },
    }),
    {
      name: "maestro-google",
      configureServer(vite) {
        vite.middlewares.use((req, res, next) => {
          if (req.url !== "/__maestro/google") return next();
          if (
            req.method !== "POST" ||
            req.headers.origin ||
            req.headers.host !== "localhost:5174"
          ) {
            res.writeHead(403).end();
            return;
          }
          res.writeHead(200, {
            "Content-Type": "application/json",
            "Cache-Control": "no-store",
          });
          res.end(
            JSON.stringify(idTokenResponse.parse({ token: google.idToken() })),
          );
        });
      },
    },
  ],
});
await server.listen();
for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, async () => {
    await server.close();
    process.exit(0);
  });
}
console.log("Maestro account fixture listening on " + origin);
