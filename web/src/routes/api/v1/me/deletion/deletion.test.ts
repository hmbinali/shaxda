// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { accountEndpoints, responseFixtures } from "@shaxda/shared/api";
import { DELETION_GRACE_MS } from "@shaxda/db";
import { testStore } from "../../_test-store";
import { GET, POST } from "./+server";
import { POST as cancel } from "./cancel/+server";

const path = accountEndpoints[4].path;
let store: ReturnType<typeof testStore>;
let now: number;
beforeEach(() => {
  now = Date.now();
  vi.spyOn(Date, "now").mockImplementation(() => now);
  store = testStore();
  store.account("owner");
  store.account("other", "board_test");
});
afterEach(() => {
  vi.restoreAllMocks();
  store.sql.close();
});

const body = { confirm: " OWNER@Example.Test ", acknowledge: "on" };

it("requires the same account after a stale session, and revokes all its sessions together", async () => {
  const stale = store.session("owner", now - 900_000);
  expect(await (await store.call(GET, path, { cookie: stale })).json()).toEqual(
    { username: null, dueAt: null, now, recent: false },
  );
  const blocked = await store.call(POST, path, { cookie: stale, body });
  expect(blocked.status).toBe(403);
  expect(await blocked.json()).toEqual({ error: { code: "reauth" } });
  const switched = await store.call(POST, path, {
    cookie: store.session("other"),
    body: { ...body, confirm: "board_test" },
  });
  expect(switched.status).toBe(403);
  expect(await switched.json()).toEqual({
    error: { code: "differentAccount" },
  });
  const fresh = store.session("owner");
  const dueAt = now + DELETION_GRACE_MS;
  expect(
    await (await store.call(POST, path, { cookie: fresh, body })).json(),
  ).toEqual({ dueAt });
  expect((await store.call(GET, path, { cookie: fresh })).status).toBe(401);
  expect((await store.call(GET, path, { cookie: stale })).status).toBe(401);
  const signedBackIn = store.session("owner");
  expect(
    await (await store.call(GET, path, { cookie: signedBackIn })).json(),
  ).toEqual({ username: null, dueAt, now, recent: true });
  now += 100;
  expect(
    await (await store.call(POST, path, { cookie: signedBackIn, body })).json(),
  ).toEqual({ dueAt });
  now = dueAt - 1;
  for (let retry = 0; retry < 2; retry++)
    expect(
      await (
        await store.call(cancel, path + "/cancel", {
          cookie: signedBackIn,
          body: {},
        })
      ).json(),
    ).toEqual(responseFixtures.cancelDeletion);
});

it("checks confirmation and acknowledgement, then refuses cancellation exactly at the deadline", async () => {
  const cookie = store.session("other");
  for (const [payload, code] of [
    [{ confirm: "board_test" }, "acknowledgeRequired"],
    [body, "confirmMismatch"],
    [{ ...body, userId: "owner" }, "invalid-request"],
  ] as const) {
    const response = await store.call(POST, path, { cookie, body: payload });
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: { code } });
  }
  const response = await store.call(POST, path, {
    cookie,
    body: { ...body, confirm: " BOARD_TEST " },
  });
  const { dueAt } = accountEndpoints[4].response.parse(await response.json());
  const signedBackIn = store.session("other");
  now = dueAt;
  const late = await store.call(cancel, path + "/cancel", {
    cookie: signedBackIn,
    body: {},
  });
  expect(late.status).toBe(409);
  expect(await late.json()).toEqual({ error: { code: "tooLateToCancel" } });
});

it("reports a failed conditional request if the resolved owner disappears before the write", async () => {
  const cookie = store.session("owner");
  const response = await store.call(
    (event) => {
      store.sql.prepare("DELETE FROM user WHERE id=?").run("owner");
      return POST(event);
    },
    path,
    { cookie, body },
  );
  expect(response.status).toBe(409);
  expect(await response.json()).toEqual({ error: { code: "requestFailed" } });
});
