/// <reference types="../../../../../../../packages/db/node_modules/@cloudflare/vitest-pool-workers/types/cloudflare-test" />
import {
  applyD1Migrations,
  env,
  reset,
  type D1Migration,
} from "cloudflare:test";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { processPendingRatings } from "@shaxda/db/rating";
import { applyRatingAdmin, planRatingAdmin } from "@shaxda/db/rating-admin";
import {
  periodPointsEndpoints,
  periodBoardStateHeader,
  responseFixtures,
} from "@shaxda/shared/api";
import { sampleMatchPayloads } from "@shaxda/shared/match-fixtures";
import { GET as board } from "./+server";
import { GET as owner } from "./me/+server";

const { DB: db, TEST_MIGRATIONS } = env as unknown as {
  DB: App.Platform["env"]["DB"];
  TEST_MIGRATIONS: D1Migration[];
};
const fixedNow = responseFixtures.periodBoard.asOf;
beforeEach(async () => {
  vi.spyOn(Date, "now").mockReturnValue(fixedNow);
  await applyD1Migrations(db, TEST_MIGRATIONS);
});
afterEach(async () => {
  vi.restoreAllMocks();
  await reset();
});

function get(
  handler: typeof board,
  query: string,
  {
    userId,
    enabled = true,
    bypass = false,
    headers,
  }: {
    userId?: string;
    enabled?: boolean;
    bypass?: boolean;
    headers?: HeadersInit;
  } = {},
) {
  const endpoint =
    handler === board ? periodPointsEndpoints[0] : periodPointsEndpoints[1];
  const url = new URL(endpoint.path + query, "https://shaxda.test");
  return handler({
    url,
    params: {},
    request: new Request(url, { headers }),
    locals: {
      user: userId ? { id: userId, username: "board_test" } : null,
      session: userId ? { userId } : null,
      sessionIndependentLeaderboard: bypass,
    },
    platform: { env: { DB: db, PROGRESSION_ENABLED: String(enabled) } },
  } as Parameters<typeof board>[0]);
}

it.each([
  ["day", 55],
  ["week", 300],
  ["month", 900],
] as const)(
  "shares a successful %s board for at most %i seconds, only after session bypass",
  async (period, seconds) => {
    const query = "?period=" + period;
    const publicResponse = await get(board, query, { bypass: true });
    expect(publicResponse.status).toBe(200);
    expect(publicResponse.headers.get("cache-control")).toBe(
      `public, max-age=0, s-maxage=${seconds}`,
    );
    expect(publicResponse.headers.has("set-cookie")).toBe(false);
    expect(publicResponse.headers.has("vary")).toBe(false);
    expect(publicResponse.headers.has(periodBoardStateHeader)).toBe(false);
    const withCredentials = await get(board, query, {
      bypass: true,
      headers: { Authorization: "Bearer fixture", Cookie: "fixture=1" },
    });
    expect([...withCredentials.headers]).toEqual([...publicResponse.headers]);
    expect(await withCredentials.text()).toBe(
      await publicResponse.clone().text(),
    );
    expect(await publicResponse.json()).toMatchObject({
      period,
      asOf: fixedNow,
      rows: [],
    });
    expect((await get(board, query)).headers.get("cache-control")).toBe(
      "private, no-store",
    );

    // Monday and the first of June. All three periods change at this midnight.
    const boundary = Date.parse("2026-06-01T00:00:00+03:00");
    vi.mocked(Date.now).mockReturnValue(boundary - 2_800);
    const before = await get(board, query, { bypass: true });
    expect(before.headers.get("cache-control")).toBe(
      "public, max-age=0, s-maxage=2",
    );
    expect(await before.json()).toMatchObject({ endMs: boundary });
    vi.mocked(Date.now).mockReturnValue(boundary);
    expect(await (await get(board, query)).json()).toMatchObject({
      startMs: boundary,
      rows: [],
    });
  },
);

it("serves processed period totals, the last published board during maintenance and the excluded owner's private total", async () => {
  const sample = sampleMatchPayloads.M2;
  const [winner, loser] = sample.players;
  const account = db.prepare(
    "INSERT INTO user (id, name, email, username) VALUES (?1, ?2, ?1, ?2)",
  );
  await db.batch([
    account.bind(winner.userId, "board_test"),
    account.bind(loser.userId, "other_test"),
    db
      .prepare(
        `INSERT INTO match
      (id, room_code, room_created_at, match_number, mode, rated, consent_policy_v, rules_v,
       replay_v, replay, starting_seat, winner_seat, end_reason, action_count, payload_hash, started_at, ended_at)
      VALUES (?, 'ABCDEFGH', 1, 1, 'invite', 1, 1, 1, 1, ?, ?, ?, 'resignation', ?, 'fixture', ?, ?)`,
      )
      .bind(
        sample.id,
        sample.replay,
        sample.startingSeat,
        sample.winnerSeat,
        sample.actionCount,
        fixedNow - 1000,
        fixedNow,
      ),
    ...sample.players.map((seat) =>
      db
        .prepare(
          `INSERT INTO match_player
      (match_id, seat, user_id, result, pieces_left, captured, ended_at) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(
          sample.id,
          seat.seat,
          seat.userId,
          seat.result,
          seat.piecesLeft,
          seat.captured,
          fixedNow,
        ),
    ),
  ]);
  const query = "?period=day";
  expect(
    await (await get(owner, query, { userId: winner.userId })).json(),
  ).toEqual({
    games: 0,
    dhibco: 0,
  });
  expect(await processPendingRatings(db)).toBe(1);
  await db
    .prepare("UPDATE player_rating SET excluded = 1 WHERE user_id = ?")
    .bind(loser.userId)
    .run();
  const publicResponse = await get(board, query, { bypass: true });
  expect(await publicResponse.json()).toEqual(responseFixtures.periodBoard);
  const own = await get(owner, query, { userId: winner.userId });
  expect(own.headers.get("cache-control")).toBe("private, no-store");
  expect(await own.json()).toEqual(responseFixtures.ownerPeriodPoints);
  expect(
    await (await get(owner, query, { userId: loser.userId })).json(),
  ).toEqual({
    games: 1,
    dhibco: 1,
  });
  const correction = {
    environment: "local",
    databaseId: "test",
    command: "invalidate-match",
    target: sample.id,
    actor: "fixture",
    reason: "period board correction",
  } as const;
  const plan = await planRatingAdmin(db, correction);
  const applied = await applyRatingAdmin(
    db,
    correction,
    plan.digest,
    {},
    {
      async afterStaging() {
        const updating = await get(board, query, { bypass: true });
        expect(updating.headers.get(periodBoardStateHeader)).toBe(
          "ratings-updating",
        );
        expect(await updating.json()).toEqual(responseFixtures.periodBoard);
      },
    },
  );
  expect(applied).toEqual({ outcome: "applied" });
  const corrected = await get(board, query, { bypass: true });
  expect(corrected.headers.has(periodBoardStateHeader)).toBe(false);
  expect(await corrected.json()).toEqual({
    ...responseFixtures.periodBoard,
    rows: [],
  });
  expect(
    await (await get(owner, query, { userId: winner.userId })).json(),
  ).toEqual({ dhibco: 0, games: 0 });
});

it("keeps input errors, storage failures and disabled responses out of the shared cache", async () => {
  await db.prepare("DROP TABLE match_rating").run();
  for (const handler of [board, owner]) {
    const options = { userId: "viewer", bypass: true };
    for (const query of [
      "",
      "?period=year",
      "?period=day&period=week",
      "?period=day&userId=other",
    ]) {
      const invalid = await get(handler, query, options);
      expect(invalid.status).toBe(400);
      expect(invalid.headers.get("cache-control")).toBe("private, no-store");
      expect(await invalid.json()).toEqual({
        error: { code: "invalid-request" },
      });
    }
    const failed = await get(handler, "?period=week", options);
    expect(failed.status).toBe(503);
    expect(failed.headers.get("cache-control")).toBe("private, no-store");
    expect(await failed.json()).toEqual({
      error: { code: "service-unavailable" },
    });
    const disabled = await get(handler, "?period=day", {
      ...options,
      enabled: false,
    });
    expect(disabled.headers.get("cache-control")).toBe("private, no-store");
    if (handler === board) {
      expect(disabled.status).toBe(200);
      expect(disabled.headers.get(periodBoardStateHeader)).toBe("disabled");
      expect(await disabled.json()).toEqual({
        ...responseFixtures.periodBoard,
        rows: [],
      });
    } else {
      expect(disabled.status).toBe(403);
      expect(await disabled.json()).toEqual({
        error: { code: "progressionDisabled" },
      });
    }
  }
  expect((await get(owner, "?period=day", { enabled: false })).status).toBe(
    401,
  );
});
