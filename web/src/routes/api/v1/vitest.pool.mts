// Run from packages/db to use the same local Workers pool and migrations.
import { resolve } from "node:path";
import { defineConfig } from "vitest/config";
import dbPool from "../../../../../packages/db/vitest.worker.config";

export default defineConfig({
  ...dbPool,
  resolve: { alias: { $lib: resolve("../../web/src/lib") } },
  test: { include: ["../../web/src/routes/api/v1/**/*.pool-test.ts"] },
});
