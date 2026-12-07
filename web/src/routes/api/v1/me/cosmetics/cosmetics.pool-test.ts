/// <reference types="../../../../../../../packages/db/node_modules/@cloudflare/vitest-pool-workers/types/cloudflare-test" />
import { applyD1Migrations, env, type D1Migration } from "cloudflare:test";
import type { RequestEvent, RequestHandler } from "@sveltejs/kit";
import { BASE_EQUIPPED } from "@shaxda/shared";
import { responseFixtures } from "@shaxda/shared/api";
import { beforeAll, expect, it } from "vitest";
import { GET as profile } from "../../players/[username]/+server";
import { GET as rating } from "../../players/[username]/rating/+server";
import { GET as progress } from "../progress/+server";
import { PUT } from "./+server";

const { DB, TEST_MIGRATIONS } = env as unknown as {
  DB: App.Platform["env"]["DB"];
  TEST_MIGRATIONS: D1Migration[];
};
const username = "board_test";
const owner = { user: { id: "owner", username }, session: { userId: "owner" } };
const path = "/api/v1/me/cosmetics";
beforeAll(async () => {
  await applyD1Migrations(DB, TEST_MIGRATIONS);
  await DB.prepare(
    "INSERT INTO user(id, name, email, username) VALUES ('owner', ?, ?, ?)",
  )
    .bind(username, responseFixtures.me.settings.email, username)
    .run();
  await DB.prepare(
    "INSERT INTO username_claim(username,user_id,claimed_at) VALUES (?,'owner',0)",
  )
    .bind(username)
    .run();
});

function call(
  handler: RequestHandler,
  path: string,
  options: {
    locals?: object;
    body?: unknown;
    enabled?: boolean;
    params?: Record<string, string>;
    db?: App.Platform["env"]["DB"] | null;
  } = {},
) {
  const url = new URL(path, "https://local.test");
  return handler({
    url,
    params: options.params ?? {},
    locals: options.locals ?? {},
    platform: {
      env: {
        DB: options.db === undefined ? DB : options.db,
        PROGRESSION_ENABLED: options.enabled === false ? "false" : "true",
      },
    },
    request: new Request(
      url,
      options.body === undefined
        ? {}
        : {
            method: "PUT",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(options.body),
          },
    ),
  } as RequestEvent);
}
function put(body: unknown, options: Parameters<typeof call>[2] = {}) {
  return call(PUT, path, { locals: owner, body, ...options });
}
async function checkError(response: Response, status: number, code: string) {
  expect(response.status).toBe(status);
  expect(response.headers.get("cache-control")).toBe("private, no-store");
  expect(await response.json()).toEqual({ error: { code } });
}
async function savedRows() {
  return (
    await DB.prepare("SELECT * FROM player_cosmetic ORDER BY user_id").all()
  ).results;
}
async function reads(enabled = true) {
  const playerPath = "/api/v1/players/" + username;
  const responses = await Promise.all([
    call(progress, "/api/v1/me/progress", { locals: owner, enabled }),
    call(profile, playerPath, { params: { username }, enabled }),
    call(rating, playerPath + "/rating", { params: { username }, enabled }),
  ]);
  return Promise.all(
    responses.map((response) => {
      expect(response.status).toBe(200);
      expect(response.headers.get("cache-control")).toBe("private, no-store");
      return response.json();
    }),
  );
}

async function seedRatedRecord() {
  const { match, replay, players } = responseFixtures.matchDetail;
  const participant =
    DB.prepare(`INSERT INTO match_player(match_id,seat,user_id,result,pieces_left,captured,ended_at)
    VALUES(?,?,?,?,?,?,?)`);
  await DB.batch([
    DB.prepare(
      `INSERT INTO match(id,room_code,room_created_at,match_number,mode,rated,consent_policy_v,rules_v,replay_v,replay,starting_seat,winner_seat,end_reason,action_count,payload_hash,started_at,ended_at)
      VALUES(?,'TESTROOM',0,1,'invite',1,1,1,1,?,?,?,?,?,'fixture',?,?)`,
    ).bind(
      match.id,
      JSON.stringify(replay.replay),
      match.startingSeat,
      match.winnerSeat,
      match.endReason,
      match.actionCount,
      match.startedAt,
      match.endedAt,
    ),
    ...(["A", "B"] as const).map((seat) => {
      const player = players[seat];
      return participant.bind(
        match.id,
        seat,
        seat === "A" ? "owner" : "other",
        player.result,
        player.piecesLeft,
        player.captured,
        match.endedAt,
      );
    }),
    DB.prepare(
      "INSERT INTO match_rating VALUES(?,1,'processed',NULL,1,1,1)",
    ).bind(match.id),
    DB.prepare(
      "INSERT INTO match_player_rating VALUES(?,'A',1530,1540,100,100,0.06,0.06,10)",
    ).bind(match.id),
    DB.prepare(
      `INSERT INTO player_rating(user_id,board_key,rating,rd,volatility,rated_games,rated_wins,rated_draws,rated_losses,streak_kind,streak_len,best_win_streak,form,peak_rating,peak_seq,last_rated_at,eligible_until,last_seq)
      VALUES('owner',1,1540,100,0.06,9,9,0,0,'win',1,1,'W',1540,1,?,0,9)`,
    ).bind(match.endedAt),
  ]);
}

it("requires an active owner and strictly validates the pair before any write", async () => {
  const before = await savedRows();
  await checkError(await put(BASE_EQUIPPED, { locals: {} }), 401, "signed-out");
  await checkError(
    await put(BASE_EQUIPPED, {
      locals: { ...owner, session: { userId: "other" } },
    }),
    401,
    "signed-out",
  );
  await checkError(
    await put(BASE_EQUIPPED, {
      locals: { ...owner, user: { id: "owner", username: null } },
    }),
    409,
    "incomplete-account",
  );
  await checkError(
    await put(BASE_EQUIPPED, {
      locals: { ...owner, pendingDeletion: { dueAt: 1 } },
    }),
    403,
    "account-pending-deletion",
  );
  for (const body of [
    { ...BASE_EQUIPPED, userId: "other" },
    { ...BASE_EQUIPPED, level: 10 },
    { board: "unknown", stones: "qori" },
    { board: "asal" },
  ]) {
    await checkError(await put(body), 400, "invalid-request");
  }
  await checkError(
    await put(BASE_EQUIPPED, { db: null }),
    503,
    "service-unavailable",
  );
  expect(await savedRows()).toEqual(before);
});

it("preserves the owner's choice across retries, locked changes, level corrections and the kill switch", async () => {
  for (const view of await reads())
    expect(view).toMatchObject({
      equipped: BASE_EQUIPPED,
      level: 1,
      dhibco: 0,
    });
  expect(await savedRows()).toEqual([]);
  expect(await (await put(BASE_EQUIPPED)).json()).toEqual({
    equipped: BASE_EQUIPPED,
  });
  await seedRatedRecord();
  const saved = responseFixtures.equipCosmetics;
  expect(await (await put(saved.equipped)).json()).toEqual(saved);
  const choice = { ...saved.equipped, board: "bacaad" };
  expect(await (await put(choice)).json()).toEqual({ equipped: choice });
  // A known timestamp proves an identical PUT does not rewrite the row.
  await DB.prepare(
    "UPDATE player_cosmetic SET updated_at=42 WHERE user_id='owner'",
  ).run();
  const rows = await savedRows();
  expect(rows).toEqual([
    {
      user_id: "owner",
      board_id: choice.board,
      stone_id: choice.stones,
      updated_at: 42,
    },
  ]);
  const retry = await put(choice);
  expect(retry.status).toBe(200);
  expect(retry.headers.get("cache-control")).toBe("private, no-store");
  expect(await retry.json()).toEqual({ equipped: choice });
  for (const locked of [
    { board: "dahab", stones: "qori" },
    { board: "asal", stones: "dahab" },
  ]) {
    await checkError(await put(locked), 403, "cosmeticLocked");
  }
  await checkError(
    await put(BASE_EQUIPPED, { enabled: false }),
    503,
    "progressionDisabled",
  );
  const [ownerOff, ...publicOff] = await reads(false);
  expect(ownerOff).toMatchObject({ equipped: BASE_EQUIPPED, level: 1 });
  for (const view of publicOff)
    for (const key of ["equipped", "level", "title", "dhibco"])
      expect(view).not.toHaveProperty(key);
  const wins = (n: number) =>
    DB.prepare(
      "UPDATE player_rating SET rated_games=?, rated_wins=? WHERE user_id='owner'",
    )
      .bind(n, n)
      .run();
  await wins(8);
  for (const view of await reads())
    expect(view).toMatchObject({
      level: 2,
      dhibco: 24,
      equipped: { board: "alwaax", stones: choice.stones },
    });
  expect(await savedRows()).toEqual(rows);
  await wins(9);
  for (const view of await reads())
    expect(view).toMatchObject({ level: 3, dhibco: 27, equipped: choice });
  expect(await savedRows()).toEqual(rows);
});
