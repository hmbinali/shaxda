// Run from packages/db to use the same local Workers pool and migrations.
// Covers the v1 API pool tests and the native sign-in code redeem on D1.
import { resolve } from "node:path";
import { defineConfig } from "vitest/config";
import dbPool from "../../../../../packages/db/vitest.worker.config";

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
  test: {
    include: [
      "../../web/src/routes/api/v1/**/*.pool-test.ts",
      "../../web/src/routes/auth/native/*.pool-test.ts",
    ],
  },
});
