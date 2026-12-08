// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { responseFixtures } from "@shaxda/shared/api";
import { testStore } from "../../_test-store";
import { GET as compact } from "../../players/[username]/rating/+server";
import { PUT as equip } from "../cosmetics/+server";
import { GET as progress } from "./+server";

let store: ReturnType<typeof testStore>;
beforeEach(() => {
  store = testStore();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(responseFixtures.progress.asOf);
  store.account("owner", "board_test");
});
afterEach(() => {
  store.sql.close();
  vi.useRealTimers();
});

it("uses the private username fallback, base equipment and the published processed record", async () => {
  const cookie = store.session("owner");
  const getOwner = async () =>
    (await store.call(progress, "/api/v1/me/progress", { cookie })).json();
  const getRating = async (username = "board_test") =>
    store.call(compact, "/api/v1/players/" + username + "/rating", {
      params: { username },
    });
  const base = {
    progressionV: 1,
    level: 1,
    asOf: Date.now(),
    firstName: "board_test",
    equipped: { board: "asal", stones: "qori" },
  };
  expect(await getOwner()).toEqual(base);
  expect(await (await getRating()).json()).toEqual({ rated: false });
  store.env.PROGRESSION_ENABLED = "true";
  expect(await getOwner()).toEqual({
    ...base,
    title: "bilow",
    dhibco: 0,
    nextAt: 10,
  });
  store.sql
    .prepare(
      `INSERT INTO player_rating(user_id,board_key,rating,rd,volatility,rated_games,rated_wins,rated_draws,rated_losses,streak_len,best_win_streak,form,peak_rating,peak_seq,last_rated_at,eligible_until,last_seq)
    VALUES('owner',1,1540,100,0.06,24,12,4,8,1,3,'WLDLW',1540,24,?,?,24)`,
    )
    .run(Date.now(), Date.now());
  const saved = await store.call(equip, "/api/v1/me/cosmetics", {
    cookie,
    method: "PUT",
    body: responseFixtures.equipCosmetics.equipped,
  });
  expect(await saved.json()).toEqual(responseFixtures.equipCosmetics);
  expect(await getOwner()).toEqual({
    ...responseFixtures.progress,
    equipped: responseFixtures.equipCosmetics.equipped,
    firstName: "board_test",
  });
  expect(await (await getRating()).json()).toEqual(
    responseFixtures.playerRating,
  );
  store.sql.exec(
    "INSERT INTO username_claim (username, user_id, claimed_at, released_at) VALUES('former_name','owner',1,2)",
  );
  expect((await getRating("former_name")).status).toBe(404);
  store.sql.exec("UPDATE user SET deletion_requested_at=1,deletion_due_at=2");
  expect((await getRating()).status).toBe(404);
  expect(
    (await store.call(progress, "/api/v1/me/progress", { cookie })).status,
  ).toBe(403);
});
