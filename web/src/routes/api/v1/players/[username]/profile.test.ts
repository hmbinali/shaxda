// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { responseFixtures } from "@shaxda/shared/api";
import { readRatingHistory } from "@shaxda/db";
import { deriveMatchStats, serializeMatchStats } from "@shaxda/shared/stats";
import { testStore } from "../../_test-store";
import { saveFixture } from "../../history/_match-fixture";
import { GET } from "./+server";

let store: ReturnType<typeof testStore>;
const asOf = responseFixtures.leaderboard.asOf;
const day = 86_400_000;
beforeEach(() => {
  store = testStore();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(asOf);
  store.account("owner", "target_test");
  store.account("opponent", "viewer_test");
});
afterEach(() => {
  store.sql.close();
  vi.useRealTimers();
});
function get(username = "target_test", cookie?: string, query = "") {
  return store.call(GET, "/api/v1/players/" + username + query, {
    params: { username },
    cookie,
  });
}
function record(userId: string, key: number, games = 1, peak = 1540) {
  store.sql
    .prepare(
      `INSERT INTO player_rating(user_id,board_key,rating,rd,volatility,rated_games,rated_wins,rated_draws,rated_losses,streak_kind,streak_len,best_win_streak,form,peak_rating,peak_seq,last_rated_at,eligible_until,last_seq)
    VALUES(?,?,?,100,0.06,?,?,0,0,'win',1,1,'W',?,1,?,?,1)`,
    )
    .run(userId, key, peak, games, games, peak, asOf, asOf + day);
}
function processed(id: string, seq: number, before: number, after: number) {
  store.sql
    .prepare("INSERT INTO match_rating VALUES(?,?,'processed',NULL,1,1,1)")
    .run(id, seq);
  store.sql
    .prepare(
      "INSERT INTO match_player_rating VALUES(?,'A',?,?,100,100,0.06,0.06,?)",
    )
    .run(id, before, after, after - before);
}
it("keeps friendly history in the participant card, mirrors the card, and counts processed stats only", async () => {
  const now = Date.now();
  const id = saveFixture(store, true, now - 1000);
  processed(id, 1, 1529.51, 1540);
  const held = saveFixture(store, true, now - 500, "Q".repeat(20));
  store.sql
    .prepare("INSERT INTO match_rating VALUES(?,2,'held',NULL,1,NULL,1)")
    .run(held);
  const friendly = saveFixture(store, false, now);
  record("owner", 1);
  record("opponent", 2, 1, 1460);
  const owner = store.session("owner"),
    viewer = store.session("opponent");
  store.env.PROGRESSION_ENABLED = "true";
  const res = await get(),
    profile = await res.json();
  expect(res.headers.get("cache-control")).toBe("private, no-store");
  expect(profile.record).toMatchObject({
    kind: "rated",
    rank: null,
    games: 1,
    wins: 1,
    winRatePercent: 100,
    form: ["win"],
  });
  expect(profile).toMatchObject({
    title: "tartame",
    dhibco: 3,
    level: 1,
    isOwner: false,
    headToHead: null,
    stats: { kind: "incomplete", missingGames: 1 },
  });
  expect(profile.matches.map((m: { rating: unknown }) => m.rating)).toEqual([
    { kind: "held" },
    { kind: "processed", delta: 10 },
  ]);
  expect(profile.ratingHistory).toMatchObject({
    games: 1,
    days: 30,
    points: [{ matchId: id, change: 10, peak: true }],
  });
  expect(JSON.stringify(profile)).not.toContain(friendly);
  expect(await (await get("target_test", owner)).json()).toMatchObject({
    headToHead: null,
    isOwner: true,
  });
  const card = (await (await get("target_test", viewer)).json()).headToHead;
  const inverse = (await (await get("viewer_test", owner)).json()).headToHead;
  expect(card.rated).toEqual({
    games: 2,
    viewerWins: 0,
    targetWins: 2,
    draws: 0,
  });
  expect(inverse.friendly.viewerWins).toBe(card.friendly.targetWins);
  expect(card.lastMeeting).toMatchObject({
    matchId: friendly,
    result: "loss",
    rated: false,
  });
  expect(inverse.lastMeeting.result).toBe("win");
  expect(card.rating.difference).toBe(-inverse.rating.difference);
  const stats = deriveMatchStats({
    replayV: 1,
    startingSeat: "A",
    actions: [{ type: "resign", player: "B" }],
  });
  if (!stats.ok) throw Error("Invalid fixture");
  store.sql
    .prepare(
      "UPDATE match SET stats_status='ok',stats_v=1,stats_json=? WHERE id=?",
    )
    .run(serializeMatchStats(stats.stats), id);
  expect((await (await get()).json()).stats).toEqual({
    kind: "complete",
    captures: 0,
    capturesPerGame: 0,
    jare: 0,
    repeatedJare: 0,
    averageDurationMs: 100,
    fastestWinMs: null,
    winsByStartingSeat: { started: 0, otherStarted: 1 },
    winsByFirstAdvantage: { own: 0, opponent: 0, undecided: 1 },
    comebackWins: 0,
    drawsByType: {
      bothBlocked: 0,
      forcedJareSpaceMaking: 0,
      drawTermination: 0,
    },
  });
  store.sql.exec(
    "UPDATE user SET deletion_requested_at=1,deletion_due_at=2 WHERE id='opponent'",
  );
  expect(await (await get("target_test", viewer)).json()).toMatchObject({
    headToHead: null,
    matches: [
      { opponent: { kind: "neutral" } },
      { opponent: { kind: "neutral" } },
    ],
  });
});
it("redirects active aliases, hides pending targets, and isolates failed chart and card reads", async () => {
  store.sql.exec(
    "INSERT INTO username_claim (username, user_id, claimed_at, released_at) VALUES('old_target','owner',1,2)",
  );
  const alias = await get("old_target", undefined, "?days=7");
  expect(alias.status).toBe(302);
  expect(alias.headers.get("location")).toBe(
    "/api/v1/players/target_test?days=7",
  );
  expect(alias.headers.get("cache-control")).toBe("private, no-store");
  const prepare = store.env.DB.prepare.bind(store.env.DB);
  vi.spyOn(store.env.DB, "prepare").mockImplementation((sql: string) => {
    if (sql.includes("t.user_id=?2") || sql.includes("mp.ended_at>=?"))
      throw Error("fixture read failure");
    return prepare(sql);
  });
  expect(
    await (await get("target_test", store.session("opponent"))).json(),
  ).toEqual(
    expect.objectContaining({
      headToHead: { kind: "unavailable" },
      ratingHistory: { kind: "unavailable" },
      record: { kind: "notRated" },
      stats: { kind: "none" },
    }),
  );
  store.sql.exec(
    "UPDATE user SET deletion_requested_at=1,deletion_due_at=2 WHERE id='owner'",
  );
  for (const name of ["old_target", "target_test", "unknown_test"]) {
    const response = await get(name);
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({
      error: { code: "player-not-found" },
    });
  }
});
it("reduces dense windows deterministically, keeps the peak, and uses future rows only for the start test", async () => {
  const times = [
    asOf - 7 * day - 1,
    asOf - 7 * day,
    ...Array.from({ length: 115 }, (_, i) => asOf - 114 + i),
    asOf + 1,
  ];
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const ids = times.map((at, i) => {
    const id = "Q".repeat(18) + alphabet[Math.floor(i / 32)] + alphabet[i % 32];
    saveFixture(store, true, at, id);
    processed(id, i + 1, 1500, i === 54 ? 1650 : 1500 + (i % 17));
    return id;
  });
  record("owner", 1, ids.length, 1650);
  store.sql.exec("UPDATE player_rating SET peak_seq=55");
  const read = (days: 7 | 30 | 90) =>
    readRatingHistory(store.env.DB, "owner", days, asOf);
  const chart = await read(7);
  expect(chart).toMatchObject({
    kind: "window",
    games: 116,
    low: 1500,
    high: 1650,
    start: { at: asOf - 7 * day, beforeWindow: true },
  });
  expect(chart.points!.length).toBeLessThanOrEqual(99);
  expect(chart.points![0]!.matchId).toBe(ids[1]);
  expect(chart.points!.at(-1)!.matchId).toBe(ids.at(-2));
  expect(chart.points!.filter((e) => e.peak).map((e) => e.matchId)).toEqual([
    ids[54],
  ]);
  expect(await read(7)).toEqual(chart);
  for (const days of [30, 90] as const)
    expect(await read(days)).toMatchObject({
      games: 117,
      start: { beforeWindow: false },
    });
  store.sql.exec("UPDATE player_rating SET peak_rating=1651");
  expect(await read(7)).toMatchObject({
    peak: { inWindow: false, endedAt: null },
  });
});

it("lists the ten newest rated games across all decision states while a friendly-only profile stays empty", async () => {
  const friendly = saveFixture(store, false, asOf);
  const before = await (await get()).json();
  expect(before).toMatchObject({
    matches: [],
    record: { kind: "notRated" },
    stats: { kind: "none" },
    ratingHistory: { kind: "notRated" },
  });
  for (const key of ["title", "level", "dhibco"])
    expect(before).not.toHaveProperty(key);
  for (const [i, letter] of [..."ABCDEFGHJKLM"].entries()) {
    const id = "M".repeat(19) + letter;
    saveFixture(store, true, asOf - 12 + i, id);
    if (i === 11 || i === 10) {
      store.sql
        .prepare("INSERT INTO match_rating VALUES(?,?,'skipped',?,1,NULL,1)")
        .run(id, i + 1, i === 11 ? "invalidated" : "pairCap");
    } else if (i === 9) {
      store.sql
        .prepare("INSERT INTO match_rating VALUES(?,?,'processed',NULL,1,1,1)")
        .run(id, i + 1);
    }
  }
  const result = await (await get()).json();
  expect(result.matches).toHaveLength(10);
  expect(
    result.matches.slice(0, 4).map((m: { rating: unknown }) => m.rating),
  ).toEqual([
    { kind: "removed" },
    { kind: "notCounted" },
    null,
    { kind: "pending" },
  ]);
  expect(JSON.stringify(result)).not.toContain(friendly);
  expect(result.matches.at(-1).matchId).toBe("M".repeat(19) + "C");
});
