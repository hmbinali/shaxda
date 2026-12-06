// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { responseFixtures } from "@shaxda/shared/api";
import { testStore } from "../../_test-store";
import { saveFixture } from "../../history/_match-fixture";
import { GET } from "./+server";

let store: ReturnType<typeof testStore>;
beforeEach(() => {
  store = testStore();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(responseFixtures.mostActive.asOf);
});
afterEach(() => {
  store.sql.close();
  vi.useRealTimers();
});

it("counts only processed games inside the seven-day window, with board-key ties and current public identities", async () => {
  store.account("owner", "owner_test");
  store.account("opponent", "opponent_test");
  for (const [key, id] of ["opponent", "owner"].entries()) {
    store.sql
      .prepare(
        `INSERT INTO player_rating(user_id,board_key,rating,rd,volatility,rated_games,rated_wins,rated_draws,rated_losses,streak_len,best_win_streak,form,peak_rating,peak_seq,last_rated_at,eligible_until,last_seq)
      VALUES(?,?,1500,200,0.06,1,0,1,0,1,0,'D',1500,1,1,1,1)`,
      )
      .run(id, key + 1);
  }
  const now = Date.now();
  for (const [index, at] of [
    now - 7 * 86_400_000,
    now - 7 * 86_400_000 + 1,
    now,
    now + 1,
    now - 1,
  ].entries()) {
    const id = "Q".repeat(19) + "ABCDE"[index];
    saveFixture(store, true, at, id);
    if (index !== 4)
      store.sql
        .prepare("INSERT INTO match_rating VALUES(?,?,'processed',NULL,1,1,1)")
        .run(id, index + 1);
  }
  const get = async (cookie?: string) =>
    store.call(GET, "/api/v1/leaderboard/active", { cookie });
  const signedOut = await get();
  const signedIn = await get(store.session("owner"));
  expect([...signedOut.headers]).toEqual([...signedIn.headers]);
  const page = await signedOut.json();
  expect(await signedIn.json()).toEqual(page);
  expect(page).toMatchObject({
    asOf: now,
    maintenance: false,
    rows: [
      { username: "opponent_test", games: 2 },
      { username: "owner_test", games: 2 },
    ],
  });
  store.sql.exec("UPDATE player_rating SET excluded=1 WHERE user_id='owner'");
  store.sql.exec(
    "UPDATE user SET deletion_requested_at=1,deletion_due_at=2 WHERE id='opponent'",
  );
  store.sql.exec("UPDATE rating_processor_state SET maintenance=1");
  expect(await (await get()).json()).toEqual({
    asOf: now,
    rows: [],
    maintenance: true,
  });
});

it("allows a shared success only with the hook's session bypass, and keeps errors private", async () => {
  const path = "/api/v1/leaderboard/active";
  const bypassed: typeof GET = (event) => {
    Object.assign(event.locals, { sessionIndependentLeaderboard: true });
    return GET(event);
  };
  expect((await store.call(GET, path)).headers.get("cache-control")).toBe(
    "private, no-store",
  );
  expect((await store.call(bypassed, path)).headers.get("cache-control")).toBe(
    "public, max-age=0, s-maxage=55",
  );
  store.sql.exec("DROP TABLE match_rating");
  const response = await store.call(bypassed, path);
  expect(response.status).toBe(503);
  expect(response.headers.get("cache-control")).toBe("private, no-store");
});
