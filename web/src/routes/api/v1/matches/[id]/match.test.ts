// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { responseFixtures, friendlyMatchFixture } from "@shaxda/shared/api";
import { MAX_STORED_REPLAY_BYTES } from "@shaxda/shared";
import { testStore } from "../../_test-store";
import { saveFixture } from "../../history/_match-fixture";
import { GET as detail } from "./+server";
import { GET as rating } from "./rating/+server";

let store: ReturnType<typeof testStore>;
beforeEach(() => {
  store = testStore();
  for (const id of ["owner", "opponent", "outsider"])
    store.account(id, id + "_test");
});
afterEach(() => store.sql.close());

const read = (id: string, handler = detail, cookie?: string) =>
  store.call(
    handler,
    "/api/v1/matches/" + id + (handler === rating ? "/rating" : ""),
    { params: { id }, cookie },
  );

it("uses the same private 404 for both routes, before reading any replay or rating seats", async () => {
  const id = saveFixture(store, false);
  const spy = vi.spyOn(store.env.DB, "prepare");
  const cookie = store.session("outsider");
  for (const handler of [detail, rating]) {
    for (const [key, session] of [
      [id, undefined],
      [id, cookie],
      ["short", cookie],
      ["Z".repeat(20), cookie],
    ] as const) {
      const response = await read(key, handler, session);
      expect([
        response.status,
        Object.fromEntries(response.headers),
        await response.text(),
      ]).toEqual([
        404,
        {
          "cache-control": "private, no-store",
          "content-type": "application/json",
        },
        '{"error":{"code":"match-not-found"}}',
      ]);
    }
  }
  expect(spy.mock.calls.map(([sql]: [string]) => sql).join(" ")).not.toMatch(
    /\breplay\b|match_player_rating/i,
  );
  const ownerSession = store.session("owner");
  expect((await (await read(id, detail, ownerSession)).json()).viewerSeat).toBe(
    "A",
  );
  expect(
    (await (await read(id, detail, store.session("opponent"))).json())
      .viewerSeat,
  ).toBe("B");
  store.sql.exec(
    "UPDATE user SET deletion_requested_at=1,deletion_due_at=2 WHERE id='opponent'",
  );
  const view = await (await read(id, detail, ownerSession)).json();
  expect(view.players.B).toEqual(friendlyMatchFixture.players.B);
  expect((await read(id, detail, store.session("opponent"))).status).toBe(404);
  store.sql
    .prepare("DELETE FROM match_player WHERE match_id=? AND seat='B'")
    .run(id);
  expect((await read(id, rating, ownerSession)).status).toBe(404);
});

it("serves the public compact replay and isolates unsupported, oversized and inconsistent replays", async () => {
  const id = saveFixture(store, true);
  const fixture = responseFixtures.matchDetail;
  const get = async () => (await read(id)).json();
  expect(await get()).toMatchObject({
    visibility: "public",
    viewerSeat: null,
    replay: fixture.replay,
    stats: { kind: "unavailable" },
  });
  const valid = JSON.stringify(fixture.replay.replay);
  for (const [rules, version, text] of [
    [2, 1, valid],
    [1, 2, valid],
    [1, 1, "{"],
    [1, 1, " ".repeat(MAX_STORED_REPLAY_BYTES) + valid],
    [1, 1, JSON.stringify({ ...fixture.replay.replay, s: "A" })],
    [1, 1, JSON.stringify({ ...fixture.replay.replay, a: [] })],
  ] as const) {
    store.sql
      .prepare("UPDATE match SET rules_v=?, replay_v=?, replay=? WHERE id=?")
      .run(rules, version, text, id);
    expect(await get()).toMatchObject({
      match: { id },
      players: { A: { piecesLeft: 1 } },
      replay: { kind: "unavailable" },
    });
  }
});

it("retains rated visibility for held and skipped matches and rounds both seats for processed events", async () => {
  const id = saveFixture(store, true);
  const get = async () => (await read(id, rating)).json();
  expect(await get()).toMatchObject({ status: "pending", seats: null });
  store.sql
    .prepare("INSERT INTO match_rating VALUES (?,1,'held',NULL,1,NULL,1)")
    .run(id);
  expect(await get()).toMatchObject({ status: "held", seats: null });
  for (const reason of ["pairCap", "invalidated"]) {
    store.sql
      .prepare(
        "UPDATE match_rating SET rating_status='skipped',rating_skip_reason=?",
      )
      .run(reason);
    expect(await get()).toMatchObject({
      status: "skipped",
      reason,
      seats: null,
    });
    expect((await read(id)).status).toBe(200);
  }
  store.sql.exec(
    "UPDATE match_rating SET rating_status='processed',rating_skip_reason=NULL,rating_algorithm_v=1",
  );
  for (const [seat, values] of Object.entries(
    responseFixtures.matchRating.seats,
  ))
    store.sql
      .prepare(
        "INSERT INTO match_player_rating VALUES (?,?,?,?,100,100,0.06,0.06,?)",
      )
      .run(
        id,
        seat,
        values.before + 0.4,
        values.after - 0.4,
        values.delta - 0.8,
      );
  expect(await get()).toEqual(responseFixtures.matchRating);
});

it("validates all H4 stored fields and isolates malformed stats from a ready replay", async () => {
  const id = saveFixture(store, true);
  const seat = {
    capturesMade: 0,
    capturesSuffered: 0,
    jareEvents: 0,
    repeatedJareEvents: 0,
    firstPlacementJare: false,
    movementTurns: 0,
    turnsBeforeFirstCapture: null,
    maxPieceAdvantage: 0,
    blockedPlayerEvents: 0,
    spaceMakingTurns: 0,
    comeback: false,
  };
  const stats = {
    v: 1,
    replayV: 1,
    players: { A: seat, B: seat },
    match: {
      phaseTransitions: [{ afterAction: 4, from: "placement", to: "gameOver" }],
      longestNoCaptureRun: 0,
    },
  };
  async function getStats(version: number, value: unknown) {
    store.sql
      .prepare(
        "UPDATE match SET stats_status='ok',stats_v=?,stats_json=? WHERE id=?",
      )
      .run(version, JSON.stringify(value), id);
    const response = await read(id);
    expect(response.status).toBe(200);
    const result = await response.json();
    expect(result.replay.kind).toBe("ready");
    return result.stats;
  }
  expect(await getStats(1, stats)).toEqual(responseFixtures.matchDetail.stats);
  expect(
    await getStats(1, {
      ...stats,
      players: {
        ...stats.players,
        A: {
          ...seat,
          jareEvents: 4,
          repeatedJareEvents: 2,
          movementTurns: 12,
          comeback: true,
          capturesMade: 3,
        },
      },
    }),
  ).toMatchObject({
    kind: "ok",
    seats: {
      A: {
        captures: 3,
        jare: 4,
        repeatedJare: 2,
        movementTurns: 12,
        comeback: true,
      },
    },
  });
  expect(await getStats(2, stats)).toEqual({ kind: "unavailable" });
  expect(await getStats(1, { ...stats, match: {} })).toEqual({
    kind: "unavailable",
  });
  expect(await getStats(1, { ...stats, unrecognized: true })).toEqual({
    kind: "unavailable",
  });
});
