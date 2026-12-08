// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  accountEndpoints,
  meEndpoints,
  responseFixtures,
} from "@shaxda/shared/api";
import { testStore } from "../_test-store";
import { GET } from "./+server";
import { POST as register } from "./registration/+server";
import { PATCH as rename } from "./username/+server";
import { PATCH as avatar } from "./avatar/+server";

let store: ReturnType<typeof testStore>;
let cookie: string;
beforeEach(() => {
  store = testStore();
  store.account("owner");
  cookie = store.session("owner");
});
afterEach(() => store.sql.close());

describe("mobile account", () => {
  it("loads private settings and starts the rename cooldown at confirmation", async () => {
    const read = () => store.call(GET, "/api/v1/me", { cookie });
    const before = await (await read()).json();
    expect(meEndpoints[0].response.parse(before)).toMatchObject({
      status: "incomplete",
      email: "owner@example.test",
    });
    expect(before.suggestions.length).toBeGreaterThan(0);

    const saved = await store.call(register, accountEndpoints[0].path, {
      cookie,
      body: {
        username: " " + responseFixtures.register.username.toUpperCase() + " ",
        avatarMode: "initial",
      },
    });
    expect(await saved.json()).toEqual(responseFixtures.register);
    const after = await read();
    expect(after.headers.get("cache-control")).toBe("private, no-store");
    expect(meEndpoints[0].response.parse(await after.json())).toMatchObject({
      status: "complete",
      settings: {
        username: responseFixtures.register.username,
        nextChangeAt: expect.any(Number),
      },
    });
    expect(
      await (
        await store.call(rename, accountEndpoints[1].path, {
          cookie,
          method: "PATCH",
          body: responseFixtures.changeUsername,
        })
      ).json(),
    ).toEqual({ error: { code: "cooldown" } });
    store.sql.exec("UPDATE user SET username_changed_at = 0");
    expect(
      await (
        await store.call(rename, accountEndpoints[1].path, {
          cookie,
          method: "PATCH",
          body: responseFixtures.changeUsername,
        })
      ).json(),
    ).toEqual(responseFixtures.changeUsername);
    expect(
      await (
        await store.call(avatar, accountEndpoints[2].path, {
          cookie,
          method: "PATCH",
          body: { avatarMode: "google" },
        })
      ).json(),
    ).toEqual(responseFixtures.changeAvatar);
    expect((await (await read()).json()).settings.avatarMode).toBe("google");
  });
  it("returns typed errors for ownership, strict input, conflicts and pending accounts", async () => {
    const body = { username: "board_test", avatarMode: "initial" };
    const check = async (response: Response, status: number, code: string) => {
      expect(response.status).toBe(status);
      expect(await response.json()).toEqual({ error: { code } });
      expect(response.headers.get("cache-control")).toBe("private, no-store");
    };
    await check(await store.call(GET, "/api/v1/me"), 401, "signed-out");
    await check(
      await store.call(GET, "/api/v1/me?userId=other", { cookie }),
      400,
      "invalid-request",
    );
    await check(
      await store.call(avatar, accountEndpoints[2].path, {
        cookie,
        method: "PATCH",
        body: { avatarMode: "google" },
      }),
      409,
      "incomplete-account",
    );
    const save = (payload: unknown) =>
      store.call(register, accountEndpoints[0].path, { cookie, body: payload });
    await check(
      await save({ ...body, userId: "other" }),
      400,
      "invalid-request",
    );
    await check(await save({ ...body, username: "admin" }), 400, "reserved");
    await check(await save({ ...body, username: "wasmo_99" }), 400, "reserved");
    await check(
      await store.call(register, accountEndpoints[0].path, {
        cookie,
        body,
        origin: "https://invalid.test",
      }),
      400,
      "invalid-request",
    );
    store.account("other", body.username);
    await check(await save(body), 409, "taken");
    expect((await save({ ...body, username: "owner_test" })).status).toBe(200);
    await check(await save(body), 409, "alreadyComplete");
    await check(
      await store.call(rename, accountEndpoints[1].path, {
        cookie,
        body: { username: "owner_test" },
        method: "PATCH",
      }),
      400,
      "unchanged",
    );
    store.sql.exec("UPDATE user SET username_changed_at=0 WHERE id='owner'");
    for (const [username, status, code] of [
      ["admin", 400, "reserved"],
      ["sh1t_head", 400, "reserved"],
      [body.username, 409, "taken"],
    ] as const) {
      await check(
        await store.call(rename, accountEndpoints[1].path, {
          cookie,
          method: "PATCH",
          body: { username },
        }),
        status,
        code,
      );
    }
    store.sql.exec(
      "UPDATE user SET deletion_requested_at=1,deletion_due_at=2 WHERE id='owner'",
    );
    expect(
      await (await store.call(GET, "/api/v1/me", { cookie })).json(),
    ).toEqual({ status: "pendingDeletion", dueAt: 2 });
    await check(await save(body), 403, "account-pending-deletion");
  });
});
