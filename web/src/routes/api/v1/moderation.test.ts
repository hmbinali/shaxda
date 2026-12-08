// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { changeUsername, forceRename } from "@shaxda/db";
import { testStore } from "./_test-store";
import { POST as report } from "./reports/+server";
import { GET as blocks } from "./me/blocks/+server";
import { PUT as block } from "./me/blocks/[username]/+server";

let store: ReturnType<typeof testStore>;
let cookie: string;
beforeEach(() => {
  store = testStore();
  store.account("owner", "cabdi");
  store.account("target", "bad_name");
  store.account("other", "hodan");
  cookie = store.session("owner");
});
afterEach(() => store.sql.close());

const account = (username: string) => ({ kind: "account", username });
const guest = { kind: "guest", displayName: "Geel", roomCode: "ABCD2345" };

async function send(body: unknown) {
  const response = await store.call(report, "/api/v1/reports", {
    cookie,
    body,
  });
  return { status: response.status, json: await response.json() };
}

async function setBlocked(username: string, blocked: unknown) {
  const response = await store.call(block, `/api/v1/me/blocks/${username}`, {
    cookie,
    method: "PUT",
    params: { username },
    body: { blocked },
  });
  return { status: response.status, json: await response.json() };
}

async function listBlocked() {
  return (await store.call(blocks, "/api/v1/me/blocks", { cookie })).json();
}

const rows = (sql: string) => store.sql.prepare(sql).all();

describe("reports", () => {
  it("stores an account report once and a guest seat report, with no ids from the client", async () => {
    const body = {
      target: account("bad_name"),
      context: "room",
      reason: "name",
    };
    expect(await send(body)).toEqual({
      status: 200,
      json: { received: true },
    });
    expect(await send({ ...body, reason: "other" })).toEqual({
      status: 200,
      json: { received: true },
    });
    expect(
      await send({ target: guest, context: "room", reason: "behaviour" }),
    ).toEqual({ status: 200, json: { received: true } });
    expect(
      rows(
        "SELECT reporter_user_id, target_user_id, target_name, context, room_code, reason FROM player_report ORDER BY id",
      ),
    ).toEqual([
      {
        reporter_user_id: "owner",
        target_user_id: "target",
        target_name: "bad_name",
        context: "room",
        room_code: null,
        reason: "name",
      },
      {
        reporter_user_id: "owner",
        target_user_id: null,
        target_name: "Geel",
        context: "room",
        room_code: "ABCD2345",
        reason: "behaviour",
      },
    ]);
  });

  it("follows a current alias and refuses self, unknown, retired and malformed targets", async () => {
    store.sql.exec("UPDATE user SET username_changed_at = 0");
    await changeUsername(store.env.DB, "target", "new_name");
    const via = (username: string) =>
      send({ target: account(username), context: "profile", reason: "name" });
    expect((await via("bad_name")).status).toBe(200);
    expect(rows("SELECT target_user_id FROM player_report")).toEqual([
      { target_user_id: "target" },
    ]);
    expect(await via("cabdi")).toEqual({
      status: 400,
      json: { error: { code: "cannot-report-self" } },
    });
    expect(await via("nobody")).toEqual({
      status: 404,
      json: { error: { code: "player-not-found" } },
    });
    await forceRename(store.env.DB, "admin", "other", Date.now());
    expect((await via("hodan")).status).toBe(404);
    expect(
      (await send({ target: guest, context: "profile", reason: "name" }))
        .status,
    ).toBe(400);
    expect(
      (
        await send({
          target: { ...account("hodan"), userId: "other" },
          context: "profile",
          reason: "name",
        })
      ).status,
    ).toBe(400);
  });

  it("returns report-limit after 10 reports in a day", async () => {
    for (let i = 0; i < 10; i++)
      expect(
        (
          await send({
            target: { ...guest, displayName: `g${i}` },
            context: "room",
            reason: "other",
          })
        ).status,
      ).toBe(200);
    expect(
      await send({ target: account("hodan"), context: "room", reason: "name" }),
    ).toEqual({ status: 429, json: { error: { code: "report-limit" } } });
  });
});

describe("blocks", () => {
  it("blocks and unblocks idempotently and lists current usernames", async () => {
    expect(await setBlocked("bad_name", true)).toEqual({
      status: 200,
      json: { username: "bad_name", blocked: true },
    });
    expect((await setBlocked("bad_name", true)).status).toBe(200);
    expect(await setBlocked("hodan", true)).toMatchObject({ status: 200 });
    expect(await listBlocked()).toEqual({
      blocked: [{ username: "bad_name" }, { username: "hodan" }],
    });

    store.sql.exec("UPDATE user SET username_changed_at = 0");
    await changeUsername(store.env.DB, "target", "new_name");
    expect(await listBlocked()).toEqual({
      blocked: [{ username: "hodan" }, { username: "new_name" }],
    });
    // The old name still finds the account and answers with the current one.
    expect(await setBlocked("bad_name", false)).toEqual({
      status: 200,
      json: { username: "new_name", blocked: false },
    });
    expect(await setBlocked("new_name", false)).toMatchObject({ status: 200 });
    expect(await listBlocked()).toEqual({ blocked: [{ username: "hodan" }] });
  });

  it("refuses self and unknown names, and lets an unknown name be unblocked", async () => {
    expect(await setBlocked("cabdi", true)).toEqual({
      status: 400,
      json: { error: { code: "cannot-block-self" } },
    });
    expect(await setBlocked("nobody", true)).toEqual({
      status: 404,
      json: { error: { code: "player-not-found" } },
    });
    expect(await setBlocked("nobody", false)).toEqual({
      status: 200,
      json: { username: "nobody", blocked: false },
    });
    expect((await setBlocked("hodan", "yes")).status).toBe(400);
  });

  it("returns block-limit at 200 blocks", async () => {
    const insert = store.sql.prepare(
      "INSERT INTO player_block (blocker_user_id, blocked_user_id, created_at) VALUES ('owner', ?, 1)",
    );
    for (let i = 0; i < 200; i++) insert.run(`filler-${i}`);
    expect(await setBlocked("hodan", true)).toEqual({
      status: 409,
      json: { error: { code: "block-limit" } },
    });
  });
});
