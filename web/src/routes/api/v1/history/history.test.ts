// @vitest-environment node
import { afterEach, beforeEach, expect, it } from "vitest";
import { historyEndpoints } from "@shaxda/shared/api";
import { testStore } from "../_test-store";
import { saveFixture } from "./_match-fixture";
import { GET } from "./+server";

let store: ReturnType<typeof testStore>;
beforeEach(() => {
  store = testStore();
});
afterEach(() => store.sql.close());

it("uses the owner keyset even across a tie, and keeps the first-page summary unfiltered", async () => {
  store.account("owner", "owner_test");
  store.account("opponent", "opponent_test");
  store.account("outsider", "outside_test");
  const cookie = store.session("owner");
  const now = Date.now();
  const rated = saveFixture(store, true, now);
  const friendly = saveFixture(store, false, now);
  const get = async (query: string, session = cookie) => {
    const response = await store.call(GET, "/api/v1/history?" + query, {
      cookie: session,
    });
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(response.status).toBe(200);
    return historyEndpoints[0].response.parse(await response.json());
  };
  const first = await get("limit=1&filter=unknown&cursor=broken");
  expect(first.filter).toBe("all");
  expect(first.summary).toEqual({
    games: 2,
    wins: 2,
    losses: 0,
    draws: 0,
    recent: ["win", "win"],
  });
  expect(first.rows.map((r) => r.id)).toEqual([friendly]);
  expect(first.nextCursor).toBeTruthy();
  const second = await get("limit=1&cursor=" + first.nextCursor);
  expect(second.rows.map((r) => r.id)).toEqual([rated]);
  expect(second.summary).toBeNull();
  expect(second.nextCursor).toBeNull();
  for (const [filter, count] of [
    ["wins", 2],
    ["losses", 0],
    ["draws", 0],
    ["rated", 1],
    ["friendly", 1],
  ] as const) {
    const filtered = await get("filter=" + filter);
    expect(filtered.rows).toHaveLength(count);
    expect(filtered.summary?.games).toBe(2);
  }
  expect((await get("", store.session("outsider"))).rows).toEqual([]);
  expect((await store.call(GET, "/api/v1/history")).status).toBe(401);
  expect(
    (await store.call(GET, "/api/v1/history?limit=51", { cookie })).status,
  ).toBe(400);
});
