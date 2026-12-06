import { applyD1Migrations, env, type D1Migration } from "cloudflare:test";
import { sampleMatchPayloads } from "@shaxda/shared/match-fixtures";
import { beforeAll, expect, it } from "vitest";
import { saveMatch } from "../match";
import { readOwnerSettings } from "./mobile-account";
import { readMatchPanels } from "./match-panels";
import { readMostActive } from "./most-active";
import { readOwnerProgress } from "./owner-progress";

const { DB, TEST_MIGRATIONS } = env as unknown as {
  DB: D1Database;
  TEST_MIGRATIONS: D1Migration[];
};
const fixture = sampleMatchPayloads.M1;
const id = fixture.players[0].userId;

beforeAll(async () => {
  await applyD1Migrations(DB, TEST_MIGRATIONS);
  await DB.prepare(
    "INSERT INTO user(id,name,email,username) VALUES(?,'board_test',?,'board_test')",
  )
    .bind(id, id + "@example.test")
    .run();
  expect(await saveMatch(DB, fixture, "fixture")).toMatchObject({
    status: "saved",
  });
});

it("reads the v1 fields from real migrations and records the index plans and D1 reads", async () => {
  const captured: { sql: string; args: unknown[] }[] = [];
  function prepare(sql: string, args: unknown[] = []) {
    return {
      bind: (...values: unknown[]) => prepare(sql, values),
      native() {
        captured.push({ sql, args });
        const stmt = DB.prepare(sql);
        return args.length ? stmt.bind(...args) : stmt;
      },
      first() {
        return this.native().first();
      },
    };
  }
  const measured = {
    prepare,
    batch: (statements: ReturnType<typeof prepare>[]) =>
      DB.batch(statements.map((s) => s.native())),
  } as unknown as D1Database;
  expect(await readOwnerSettings(measured, id)).toMatchObject({
    username: "board_test",
    deletion_due_at: null,
  });
  expect(await readMatchPanels(measured, fixture.id)).toMatchObject({
    rules_v: 1,
    replay_v: 1,
    replay: fixture.replay,
    stats_status: "none",
  });
  expect(await readOwnerProgress(measured, id, fixture.endedAt)).toEqual({
    dhibco: 0,
    title: "bilow",
    level: 1,
    nextAt: 10,
  });
  expect(await readMostActive(measured, fixture.endedAt)).toEqual({
    asOf: fixture.endedAt,
    maintenance: false,
    rows: [],
  });
  const expected = [
    "sqlite_autoindex_user_1",
    "sqlite_autoindex_match_1",
    "sqlite_autoindex_player_rating_1",
    "match_rated_ended_idx",
    "INTEGER PRIMARY KEY",
  ];
  expect(captured).toHaveLength(expected.length);
  for (const [index, { sql, args }] of captured.entries()) {
    const { results } = await DB.prepare("EXPLAIN QUERY PLAN " + sql)
      .bind(...args)
      .all<{ detail: string }>();
    const plan = results.map((row) => row.detail).join("\n");
    expect(plan).toContain(expected[index]);
    expect(plan).not.toMatch(/\bSCAN (m|mp|p|u)\b/);
    const { meta } = await DB.prepare(sql)
      .bind(...args)
      .all();
    expect(meta.rows_written).toBe(0);
    expect(meta.rows_read).toBeLessThan(25);
    console.info("mobileReadPlan", {
      index: expected[index],
      rowsRead: meta.rows_read,
      plan,
    });
  }
});
