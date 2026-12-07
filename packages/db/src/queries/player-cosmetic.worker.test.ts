import { applyD1Migrations, env, type D1Migration } from "cloudflare:test";
import { beforeAll, expect, it } from "vitest";
import {
  READ_EQUIPPED_SQL,
  UPSERT_EQUIPPED_SQL,
  readEquippedCosmetics,
  upsertEquippedCosmetics,
} from "./player-cosmetic";

const { DB, TEST_MIGRATIONS } = env as unknown as {
  DB: D1Database;
  TEST_MIGRATIONS: D1Migration[];
};
beforeAll(() => applyD1Migrations(DB, TEST_MIGRATIONS));

it("returns Asal and Qori without creating a row, even at the highest level", async () => {
  expect(await readEquippedCosmetics(DB, "new-owner", 10)).toEqual({
    board: "asal",
    stones: "qori",
  });
  expect(
    await DB.prepare("SELECT user_id FROM player_cosmetic WHERE user_id = ?")
      .bind("new-owner")
      .first(),
  ).toBeNull();
});

it("upserts one pair per owner and leaves the timestamp alone on retry", async () => {
  const initial = { board: "alwaax", stones: "dhoobo" } as const;
  const changed = { board: "bacaad", stones: "qori" } as const;
  await upsertEquippedCosmetics(DB, "owner-a", initial, 100);
  await upsertEquippedCosmetics(DB, "owner-b", initial, 150);
  expect(await readEquippedCosmetics(DB, "owner-a", 3)).toEqual(initial);
  await upsertEquippedCosmetics(DB, "owner-a", changed, 200);
  await upsertEquippedCosmetics(DB, "owner-a", changed, 300);
  expect(await readEquippedCosmetics(DB, "owner-a", 3)).toEqual(changed);
  expect(await readEquippedCosmetics(DB, "owner-b", 3)).toEqual(initial);
  expect(
    await DB.prepare("SELECT updated_at FROM player_cosmetic WHERE user_id = ?")
      .bind("owner-a")
      .first("updated_at"),
  ).toBe(200);
});

it("resolves a locked board or stone independently and restores the choice when the level recovers", async () => {
  const mixed = { board: "dheri", stones: "quruurux" } as const;
  await upsertEquippedCosmetics(DB, "corrected", mixed, 100);
  expect(await readEquippedCosmetics(DB, "corrected", 3)).toEqual({
    board: "bacaad",
    stones: "quruurux",
  });
  expect(await readEquippedCosmetics(DB, "corrected", 5)).toEqual(mixed);
  await upsertEquippedCosmetics(
    DB,
    "corrected",
    { board: "asal", stones: "luul" },
    200,
  );
  expect(await readEquippedCosmetics(DB, "corrected", 2)).toEqual({
    board: "asal",
    stones: "quruurux",
  });
});

it("records the query plans for the primary-key read and single-row upsert", async () => {
  const readArgs = ["plan-owner"];
  const writeArgs = ["plan-owner", "asal", "qori", 100];
  async function plan(sql: string, args: (string | number)[]) {
    const { results } = await DB.prepare("EXPLAIN QUERY PLAN " + sql)
      .bind(...args)
      .all<{ detail: string }>();
    return results.map(({ detail }) => detail);
  }
  expect(await plan(READ_EQUIPPED_SQL, readArgs)).toEqual([
    "SEARCH player_cosmetic USING INDEX sqlite_autoindex_player_cosmetic_1 (user_id=?)",
  ]);
  // SQLite emits no query-plan rows for INSERT ... VALUES ... ON CONFLICT.
  expect(await plan(UPSERT_EQUIPPED_SQL, writeArgs)).toEqual([]);
  const insert = await DB.prepare(UPSERT_EQUIPPED_SQL)
    .bind(...writeArgs)
    .run();
  const read = await DB.prepare(READ_EQUIPPED_SQL)
    .bind(...readArgs)
    .all();
  const update = await DB.prepare(UPSERT_EQUIPPED_SQL)
    .bind("plan-owner", "bacaad", "qori", 200)
    .run();
  expect(insert.meta.changes).toBe(1);
  expect(read.meta).toMatchObject({ rows_read: 1, rows_written: 0 });
  expect(update.meta).toMatchObject({
    changes: 1,
    rows_read: 1,
    rows_written: 1,
  });
});
