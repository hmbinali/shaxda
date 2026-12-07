import {
  applyD1Migrations,
  env,
  reset,
  type D1Migration,
} from "cloudflare:test";
import { type MatchPayload, matchPayloadHash } from "@shaxda/shared";
import { sampleMatchPayloads } from "@shaxda/shared/match-fixtures";
import { periodRange, POINTS } from "@shaxda/shared/progression";
import { afterEach, beforeEach, expect, it } from "vitest";
import { saveMatch } from "../match";
import { processPendingRatings } from "../rating";
import { applyRatingAdmin, planRatingAdmin } from "../rating-admin";
import {
  ownerPeriodPointsSql,
  periodBoardSql,
  readOwnerPeriodPoints,
  readPeriodPointsBoard,
} from "./period-points";

const { DB: db, TEST_MIGRATIONS } = env as unknown as {
  DB: D1Database;
  TEST_MIGRATIONS: D1Migration[];
};
// A Monday and the first of the month. All three EAT periods change together.
const midnight = Date.parse("2026-06-01T00:00:00.000+03:00");
const today = { ...periodRange("day", midnight), asOf: midnight };
beforeEach(() => applyD1Migrations(db, TEST_MIGRATIONS));
afterEach(() => reset());

async function accounts(...ids: string[]) {
  const insert = db.prepare(
    "INSERT INTO user (id, name, email, username) VALUES (?1, ?1, ?1, ?1)",
  );
  await db.batch(ids.map((id) => insert.bind(id)));
}

async function game(
  number: number,
  a: string,
  b: string,
  {
    endedAt = midnight,
    sample = "M2",
    rulesV = sampleMatchPayloads.M2.rulesV,
  }: { endedAt?: number; sample?: "M1" | "M2" | "M5"; rulesV?: number } = {},
) {
  const base = sampleMatchPayloads[sample];
  const payload: MatchPayload = {
    ...base,
    id: String(number)
      .replaceAll("0", "Q")
      .replaceAll("1", "R")
      .padStart(20, "S"),
    matchNumber: number,
    startedAt: endedAt - 1000,
    endedAt,
    rulesV,
    rated: sample === "M1" ? 0 : 1,
    consentPolicyV: sample === "M1" ? null : 1,
    players: [
      { ...base.players[0], userId: a },
      { ...base.players[1], userId: b },
    ],
  };
  expect(
    await saveMatch(db, payload, await matchPayloadHash(payload)),
  ).toMatchObject({
    status: "saved",
  });
  return payload.id;
}

it("splits adjacent EAT periods at match end and keeps an excluded player's own totals", async () => {
  await accounts("visible", "excluded");
  await game(1, "visible", "excluded", { endedAt: midnight - 1 }); // 23:59:59.999 EAT
  await game(2, "visible", "excluded", { sample: "M5" }); // 00:00:00.000 EAT
  expect(await processPendingRatings(db)).toBe(2);
  await db
    .prepare("UPDATE player_rating SET excluded = 1 WHERE user_id = 'excluded'")
    .run();

  for (const period of ["day", "week", "month"] as const) {
    for (const [asOf, visible, excluded] of [
      [midnight - 1, 3, 1],
      [midnight, 2, 2],
    ] as const) {
      const range = periodRange(period, asOf);
      const board = await readPeriodPointsBoard(db, { ...range, asOf });
      expect(board.rows).toHaveLength(1);
      expect(board.rows[0]).toMatchObject({
        rank: 1,
        username: "visible",
        title: "bilow",
        games: 1,
        dhibco: visible,
      });
      expect(await readOwnerPeriodPoints(db, "excluded", range)).toEqual({
        games: 1,
        dhibco: excluded,
      });
    }
  }
});

it("counts only published processed rated results and reflects a correction on the next read", async () => {
  await accounts("winner", "opponent", "third");
  const corrected = await game(1, "winner", "third");
  await game(2, "winner", "opponent", { sample: "M1" }); // friendly
  await game(3, "winner", "opponent", { rulesV: 999 }); // held
  for (const n of [4, 5, 6, 7])
    await game(n, "winner", "opponent", { sample: "M5" }); // fourth is cap-skipped
  expect(await processPendingRatings(db)).toBe(7);

  const own = () => readOwnerPeriodPoints(db, "winner", today);
  expect(await own()).toEqual({ games: 4, dhibco: 9 });
  const request = {
    command: "invalidate-match",
    environment: "local",
    databaseId: "test",
    target: corrected,
    actor: "fixture",
    reason: "fixture correction",
  } as const;
  const plan = await planRatingAdmin(db, request);
  expect(await applyRatingAdmin(db, request, plan.digest)).toEqual({
    outcome: "applied",
  });
  await game(8, "winner", "opponent"); // still pending
  expect(await own()).toEqual({ games: 3, dhibco: 6 });
  expect(await readOwnerPeriodPoints(db, "third", today)).toEqual({
    games: 0,
    dhibco: 0,
  });

  await db
    .prepare("UPDATE rating_processor_state SET maintenance = 1 WHERE id = 1")
    .run();
  const board = await readPeriodPointsBoard(db, today);
  expect(board.maintenance).toBe(true);
  expect(
    board.rows.map(({ username, games, dhibco }) => ({
      username,
      games,
      dhibco,
    })),
  ).toEqual([
    { username: "winner", games: 3, dhibco: 6 },
    { username: "opponent", games: 3, dhibco: 6 },
  ]);
});

it("joins current public identities and drops incomplete, pending and finalized accounts", async () => {
  await accounts("active", "pending", "final", "incomplete");
  for (const [i, opponent] of ["pending", "final", "incomplete"].entries())
    await game(i + 1, "active", opponent);
  expect(await processPendingRatings(db)).toBe(3);
  await db.batch([
    db.prepare("UPDATE user SET username = 'renamed' WHERE id = 'active'"),
    db.prepare("UPDATE user SET username = NULL WHERE id = 'incomplete'"),
    db.prepare(
      "UPDATE user SET deletion_requested_at = 1, deletion_due_at = 2 WHERE id IN ('pending', 'final')",
    ),
    db.prepare(
      "UPDATE user SET deleted_at = 3, username = NULL WHERE id = 'final'",
    ),
    db.prepare(
      "UPDATE player_rating SET rd = 110, rating = 1600 WHERE user_id = 'active'",
    ),
  ]);
  const { rows } = await readPeriodPointsBoard(db, today);
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({
    username: "renamed",
    title: "xeeldheere",
    dhibco: 9,
    games: 3,
  });
  expect(rows[0]).not.toHaveProperty("user_id");
});

it("orders the top 100 by points, fewer games, then board key and reads owners below the cutoff", async () => {
  await accounts("first_win", "second_win", "twice_lost");
  await game(1, "first_win", "twice_lost");
  await game(2, "second_win", "twice_lost");
  const tied = Array.from({ length: 100 }, (_, i) => `draw_${i}`);
  await accounts(...tied);
  for (let i = 0; i < tied.length; i += 2)
    await game(3 + i / 2, tied[i]!, tied[i + 1]!, { sample: "M5" });
  for (const count of [25, 25, 2])
    expect(await processPendingRatings(db)).toBe(count);

  const { rows } = await readPeriodPointsBoard(db, today);
  // twice_lost has an earlier board key than the draws, but needed two games.
  expect(rows.map((r) => r.username)).toEqual([
    "first_win",
    "second_win",
    ...tied.slice(0, 98),
  ]);
  expect(rows[99]).toMatchObject({ rank: 100, games: 1, dhibco: 2 });
  expect(await readOwnerPeriodPoints(db, "twice_lost", today)).toEqual({
    games: 2,
    dhibco: 2,
  });
}, 30_000);

it("returns empty totals and records the indexed period and owner query plans", async () => {
  expect((await readPeriodPointsBoard(db, today)).rows).toEqual([]);
  expect(await readOwnerPeriodPoints(db, "new_player", today)).toEqual({
    games: 0,
    dhibco: 0,
  });
  const args = [
    today.startMs,
    today.endMs,
    POINTS.win,
    POINTS.draw,
    POINTS.loss,
  ];
  async function explain(sql: string, bindings: (string | number)[]) {
    const result = await db
      .prepare("EXPLAIN QUERY PLAN " + sql)
      .bind(...bindings)
      .all<{ detail: string }>();
    return result.results.map((row) => row.detail);
  }
  const boardPlan = await explain(periodBoardSql, args);
  const ownPlan = await explain(ownerPeriodPointsSql, [...args, "new_player"]);
  // Local Miniflare D1, migrations 0000–0005. Only the grouped period rows
  // are scanned. All persistent tables use a bounded range or a key lookup.
  expect(boardPlan).toEqual([
    "CO-ROUTINE earned",
    "SEARCH m USING INDEX match_rated_ended_idx (rated=? AND ended_at>? AND ended_at<?)",
    "SEARCH mr USING INDEX sqlite_autoindex_match_rating_1 (match_id=?)",
    "SEARCH mp USING INDEX sqlite_autoindex_match_player_1 (match_id=?)",
    "USE TEMP B-TREE FOR GROUP BY",
    "SCAN earned",
    "SEARCH p USING INDEX sqlite_autoindex_player_rating_1 (user_id=?)",
    "SEARCH u USING INDEX sqlite_autoindex_user_1 (id=?)",
    "USE TEMP B-TREE FOR ORDER BY",
  ]);
  expect(ownPlan).toEqual([
    "SEARCH mp USING INDEX match_player_owner_idx (user_id=? AND ended_at>? AND ended_at<?)",
    "SEARCH m USING INDEX sqlite_autoindex_match_1 (id=?)",
    "SEARCH mr USING INDEX sqlite_autoindex_match_rating_1 (match_id=?)",
  ]);
});
