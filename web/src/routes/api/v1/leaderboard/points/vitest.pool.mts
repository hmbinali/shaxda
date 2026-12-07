// Run from packages/db to reuse the Workers pool and its migrated local D1.
import { defineConfig } from "vitest/config";
import dbPool from "../../../../../../../packages/db/vitest.worker.config";

export default defineConfig({
  ...dbPool,
  test: {
    include: ["../../web/src/routes/api/v1/leaderboard/points/*.pool-test.ts"],
  },
});
