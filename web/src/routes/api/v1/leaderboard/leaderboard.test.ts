// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { responseFixtures } from "@shaxda/shared/api";
import { testStore } from "../_test-store";
import { handle } from "../../../../hooks.server";
import { GET as page } from "./+server";
import { GET as standing } from "./me/+server";

const path = "/api/v1/leaderboard";
let store: ReturnType<typeof testStore>;
beforeEach(() => {
  store = testStore();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(responseFixtures.leaderboard.asOf);
  store.env.PROGRESSION_ENABLED = "true";
  for (let key = 1; key <= 10; key++) {
    const id = "test_" + key;
    store.account(id, id);
    store.sql
      .prepare(
        `INSERT INTO player_rating(user_id,board_key,rating,rd,volatility,rated_games,rated_wins,rated_draws,rated_losses,streak_kind,streak_len,best_win_streak,form,peak_rating,peak_seq,last_rated_at,eligible_until,last_seq)
      VALUES(?,?,?,110,0.06,24,12,4,8,'win',1,3,'WLDLW',1540,1,?,?,1)`,
      )
      .run(id, key, key === 7 ? 1540.2 : 1540, Date.now(), Date.now() + 1);
  }
});
afterEach(() => {
  store.sql.close();
  vi.useRealTimers();
});
const getStanding = (cookie?: string) =>
  store.call(standing, path + "/me", { cookie });
it("uses the exact sort key and counts ranks at edited and tied cursors", async () => {
  const get = (query: string, cookie?: string) =>
    store.call(
      async (event) => {
        Object.assign(event, { route: { id: path } });
        return handle({ event, resolve: async () => page(event) });
      },
      path + query,
      { cookie },
    );
  const result = await get("?limit=2"),
    authed = await get("?limit=2", store.session("test_4"));
  expect(result.headers.get("cache-control")).toBe(
    "public, max-age=0, s-maxage=55",
  );
  expect([...result.headers]).toEqual([...authed.headers]);
  const first = await result.json();
  expect(first).toEqual(await authed.json());
  expect(first.rows.map((r: { username: string }) => r.username)).toEqual([
    "test_7",
    "test_1",
  ]);
  expect(first.rows[0]).toEqual({
    ...responseFixtures.leaderboard.rows[0],
    username: "test_7",
    initial: "T",
    avatarColor: first.rows[0].avatarColor,
  });
  for (const [cursor, rank] of [
    [first.nextCursor, 3],
    [btoa("[1,1540.1,1]").replace(/=+$/, ""), 2],
  ]) {
    expect((await (await get("?cursor=" + cursor)).json()).rows[0].rank).toBe(
      rank,
    );
  }
  const invalid = await get("?cursor=!");
  expect(invalid.status).toBe(400);
  expect(invalid.headers.get("cache-control")).toBe("private, no-store");
  store.env.PROGRESSION_ENABLED = "false";
  expect((await (await get("")).json()).rows[0]).not.toHaveProperty("title");
});
it("returns exactly three neighbours per side and reevaluates eligibility and all ordered reasons", async () => {
  const cookie = store.session("test_4");
  const get = async () => {
    const res = await getStanding(cookie);
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    return (await res.json()).standing;
  };
  const ranked = await get();
  expect(ranked.rank).toBe(5);
  expect(ranked.above.map((r: { rank: number }) => r.rank)).toEqual([2, 3, 4]);
  expect(ranked.below.map((r: { rank: number }) => r.rank)).toEqual([6, 7, 8]);
  store.sql
    .prepare(
      "UPDATE player_rating SET rated_games=9,rated_wins=1,rated_draws=0,rd=111,last_rated_at=?,eligible_until=?,excluded=1 WHERE user_id='test_4'",
    )
    .run(Date.now() - 90 * 86400000, Date.now());
  expect((await get()).reasons).toEqual([
    "tooFewGames",
    "provisional",
    "inactive",
    "excluded",
  ]);
  store.sql.exec(
    "UPDATE user SET deletion_requested_at=1,deletion_due_at=2 WHERE id='test_4'",
  );
  expect(await (await getStanding(cookie)).json()).toEqual({
    status: "signedOut",
    account: { status: "pendingDeletion", dueAt: 2 },
  });
  expect(await (await getStanding()).json()).toEqual({
    status: "signedOut",
    account: null,
  });
  store.account("new");
  expect(await (await getStanding(store.session("new"))).json()).toEqual({
    status: "incomplete",
    account: { status: "incomplete" },
  });
});
