// Run from packages/db to reuse its Workers pool, local D1 and migrations.
import { resolve } from "node:path";
import dbPool from "../../../../../packages/db/vitest.worker.config";
import { defineConfig } from "vitest/config";

export default defineConfig({
  ...dbPool,
  resolve: {
    alias: {
      $lib: resolve("../../web/src/lib"),
      "$app/server": resolve(
        "../../web/node_modules/@sveltejs/kit/src/runtime/app/server/index.js",
      ),
    },
  },
  test: { include: ["../../web/src/routes/auth/native/*.pool-test.ts"] },
});
