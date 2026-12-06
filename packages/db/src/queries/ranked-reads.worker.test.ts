import { applyD1Migrations, env, type D1Migration } from "cloudflare:test";
import { beforeAll, expect, it } from "vitest";
import {
  readLeaderboardPage,
  readLeaderboardStanding,
  readPublicRankForUser,
} from "./leaderboard";
import { readProfileRecord } from "./profile";
import { readHeadToHead, readRatingHistory } from "./profile-history";
const { DB, TEST_MIGRATIONS } = env as unknown as {
  DB: D1Database;
  TEST_MIGRATIONS: D1Migration[];
};
beforeAll(() => applyD1Migrations(DB, TEST_MIGRATIONS));

// Local Miniflare D1 measurements (2026-12-07), summed meta.rows_read per call:
// - Empty migrated board: page 1 reads 1 row (processor state).
// - 12 listed players tied on rating, limit 10: first page 23, page 2 with
//   count-ahead 37, last standing 54, last public rank 29.
// - One saved game at that rank: record 40, pair 6, seven-day chart 6.
// - 5,000 shared processed games plus the 12 listed fixtures: record 15,094,
//   pair 15,002, 90-day chart 10,003. Peak lookup uses match.seq.
// Board pages seek player_rating_board_idx; personal reads seek the user
// and rating primary keys. All three match walks start at match_player_owner_idx
// and join on primary/unique keys. The test prints the full plans and measured
// totals, including each D1 batch. These are local fixtures.
//
// Capture the SQL the shipping functions actually execute. A plan on a separate
// sample query could keep passing even if a route stopped using the index.
async function measure<T>(label: string, read: (db: D1Database) => Promise<T>) {
  const statements: { sql: string; args: unknown[] }[] = [];
  function prepare(sql: string, args: unknown[] = []) {
    return {
      bind: (...values: unknown[]) => prepare(sql, values),
      native() {
        statements.push({ sql, args });
        return DB.prepare(sql).bind(...args);
      },
      first() {
        return this.native().first();
      },
    };
  }
  const db = {
    prepare,
    batch: (batch: ReturnType<typeof prepare>[]) =>
      DB.batch(batch.map((s) => s.native())),
  } as unknown as D1Database;
  const result = await read(db);
  let rowsRead = 0;
  const plans: string[][] = [];
  for (const { sql, args } of statements) {
    const { meta } = await DB.prepare(sql)
      .bind(...args)
      .all();
    rowsRead += meta.rows_read;
    const plan = (
      await DB.prepare("EXPLAIN QUERY PLAN " + sql)
        .bind(...args)
        .all<{ detail: string }>()
    ).results.map((r) => r.detail);
    expect(meta.rows_written).toBe(0);
    expect(plan.join("\n")).not.toMatch(
      /\bSCAN (?:p|mp|m|u|v|t|s|user|player_rating|match_player_rating)\b/,
    );
    plans.push(plan);
  }
  console.info("rankedReadPlan", { label, rowsRead, plans });
  return result;
}
it("records the empty board and indexed first, deep, standing, rank and profile reads", async () => {
  const asOf = 1_800_000_000_000;
  expect(
    (await measure("empty", (db) => readLeaderboardPage(db, { asOf }))).rows,
  ).toHaveLength(0);
  for (let k = 1; k <= 12; k++) {
    const id = "fixture_" + k;
    await DB.batch([
      DB.prepare(
        "INSERT INTO user(id,name,email,username) VALUES(?1,?1,?1,?1)",
      ).bind(id),
      DB.prepare(
        `INSERT INTO player_rating(user_id,board_key,rating,rd,volatility,rated_games,rated_wins,rated_losses,rated_draws,streak_len,best_win_streak,form,peak_rating,peak_seq,last_rated_at,eligible_until,last_seq)
        VALUES(?,?,1500,100,.06,10,5,5,0,0,1,'WL',1515,1,?,?,10)`,
      ).bind(id, k, asOf, asOf + 1),
    ]);
  }
  const first = await measure("first", (db) =>
    readLeaderboardPage(db, { asOf, limit: 10 }),
  );
  expect(first.rows[0]!.rank).toBe(1);
  const deep = await measure("deep", (db) =>
    readLeaderboardPage(db, { asOf, limit: 10, after: first.nextCursor! }),
  );
  expect(deep.rows.map((r) => r.rank)).toEqual([11, 12]);
  const standing = await measure("tail standing", (db) =>
    readLeaderboardStanding(db, { asOf, userId: "fixture_12" }),
  );
  expect(standing.standing).toMatchObject({ rank: 12, below: [] });
  expect(
    await measure("tail rank", (db) =>
      readPublicRankForUser(db, "fixture_12", asOf),
    ),
  ).toBe(12);
  expect(await readPublicRankForUser(DB, "fixture_12", asOf + 1)).toBeNull();

  const id = "Q".repeat(20);
  await DB.batch([
    DB.prepare(
      `INSERT INTO match (id,room_code,room_created_at,match_number,mode,rated,consent_policy_v,rules_v,replay_v,replay,starting_seat,winner_seat,end_reason,action_count,payload_hash,started_at,ended_at) VALUES(?,'fixture',0,1,'invite',1,1,1,1,'{}','A','A','resignation',2,'fixture',0,?)`,
    ).bind(id, asOf),
    DB.prepare(
      "INSERT INTO match_player VALUES(?1,'A','fixture_12','win',1,0,?2),(?1,'B','fixture_11','loss',1,0,?2)",
    ).bind(id, asOf),
    DB.prepare(
      "INSERT INTO match_rating VALUES(?,1,'processed',NULL,1,1,0)",
    ).bind(id),
    DB.prepare(
      "INSERT INTO match_player_rating VALUES(?,'A',1500,1515,100,99,.06,.06,15)",
    ).bind(id),
  ]);
  expect(
    (
      await measure("profile", (db) =>
        readProfileRecord(db, "fixture_12", asOf, true),
      )
    ).record,
  ).toMatchObject({ rank: 12 });
  expect(
    await measure("card", (db) =>
      readHeadToHead(db, "fixture_11", "fixture_12", asOf),
    ),
  ).toMatchObject({ rated: { games: 1 } });
  expect(
    await measure("chart", (db) =>
      readRatingHistory(db, "fixture_12", 7, asOf),
    ),
  ).toMatchObject({ games: 1 });
  await measureDenseProfile(asOf);
}, 60_000);

async function measureDenseProfile(asOf: number) {
  await DB.batch([
    DB.prepare(
      "INSERT INTO user(id,name,email,username) VALUES('dense_a','dense_a','dense_a','dense_a'),('dense_b','dense_b','dense_b','dense_b')",
    ),
    DB.prepare(
      `WITH RECURSIVE n(i) AS (VALUES(1) UNION ALL SELECT i+1 FROM n WHERE i<5000)
      INSERT INTO match(id,room_code,room_created_at,match_number,mode,rated,consent_policy_v,rules_v,replay_v,replay,starting_seat,winner_seat,end_reason,action_count,payload_hash,started_at,ended_at)
      SELECT 'D'||replace(replace(printf('%019X',i),'0','S'),'1','T'),'dense',0,i,'invite',1,1,1,1,'{}','A','A','resignation',2,'fixture',?1-5001+i,?1-5000+i FROM n`,
    ).bind(asOf),
    ...(["A", "B"] as const).map((seat) =>
      DB.prepare(
        `INSERT INTO match_player
      SELECT id,?,?,?,1,0,ended_at FROM match WHERE room_code='dense' AND room_created_at=0`,
      ).bind(
        seat,
        seat === "A" ? "dense_a" : "dense_b",
        seat === "A" ? "win" : "loss",
      ),
    ),
    DB.prepare(
      `INSERT INTO match_rating SELECT id,seq,'processed',NULL,1,1,0 FROM match WHERE room_code='dense' AND room_created_at=0`,
    ),
    DB.prepare(
      `INSERT INTO match_player_rating SELECT id,'A',1500,1500,100,100,.06,.06,0 FROM match WHERE room_code='dense' AND room_created_at=0`,
    ),
    DB.prepare(
      `INSERT INTO player_rating(user_id,board_key,rating,rd,volatility,rated_games,rated_wins,rated_losses,rated_draws,streak_len,best_win_streak,form,peak_rating,peak_seq,last_rated_at,eligible_until,last_seq)
      SELECT 'dense_a',100,1500,100,.06,5000,5000,0,0,0,1,'WWWWW',1500,min(seq),?1,?1+1,max(seq) FROM match WHERE room_code='dense' AND room_created_at=0`,
    ).bind(asOf),
  ]);
  const profile = await measure("5k profile", (db) =>
    readProfileRecord(db, "dense_a", asOf, false),
  );
  expect(profile.stats).toEqual({ kind: "incomplete", missingGames: 5000 });
  expect(profile.matches).toHaveLength(10);
  expect(
    await measure("5k card", (db) =>
      readHeadToHead(db, "dense_a", "dense_b", asOf),
    ),
  ).toMatchObject({ rated: { games: 5000, viewerWins: 5000 } });
  const chart = await measure("5k chart", (db) =>
    readRatingHistory(db, "dense_a", 90, asOf),
  );
  expect(chart).toMatchObject({ games: 5000, high: 1500, low: 1500 });
  expect(chart.points!.length <= 99).toBe(true);
}
