// @vitest-environment node
import { isHttpError, isRedirect } from "@sveltejs/kit";
import { fileReport, resolveProfile } from "@shaxda/db";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { testStore } from "../../api/v1/_test-store";
import { actions, load } from "./+page.server";

let store: ReturnType<typeof testStore>;
beforeEach(async () => {
  store = testStore();
  store.account("cabdi", "cabdi");
  store.account("target", "bad_name");
  await fileReport(store.env.DB, {
    reporterId: "cabdi",
    target: { kind: "account", userId: "target", name: "bad_name" },
    context: "profile",
    reason: "name",
    now: Date.now(),
  });
  await fileReport(store.env.DB, {
    reporterId: "cabdi",
    target: { kind: "guest", name: "Wasmo", roomCode: "ABCD2345" },
    context: "room",
    reason: "behaviour",
    now: Date.now(),
  });
});
afterEach(() => store.sql.close());

function event(userId: string | null, form?: Record<string, string>) {
  const url = new URL("https://shaxda.example/admin/reports");
  return {
    url,
    setHeaders: () => {},
    locals: { user: userId === null ? null : { id: userId } },
    platform: { env: { ...store.env, ADMIN_USER_IDS: "admin" } },
    request: new Request(url, {
      method: "POST",
      body: new URLSearchParams(form ?? {}),
    }),
  } as never;
}

async function caught(run: () => unknown) {
  return Promise.resolve()
    .then(run)
    .catch((error: unknown) => error);
}

describe("admin reports", () => {
  it("redirects signed-out users and forbids non-admins on reads and actions", async () => {
    const redirected = await caught(() => load(event(null)));
    expect(isRedirect(redirected)).toBe(true);
    expect(redirected).toMatchObject({
      location: "/login?returnTo=%2Fadmin%2Freports",
    });
    expect(isHttpError(await caught(() => load(event("cabdi"))), 403)).toBe(
      true,
    );
    const key = "account:target";
    for (const action of [actions.dismiss, actions.rename]) {
      expect(
        isHttpError(await caught(() => action(event("cabdi", { key }))), 403),
      ).toBe(true);
    }
    expect(store.sql.prepare("SELECT status FROM player_report").all()).toEqual(
      [{ status: "open" }, { status: "open" }],
    );
  });

  it("lists open reports grouped by target", async () => {
    const data = (await load(event("admin"))) as {
      groups: { key: string; currentName: string | null }[];
    };
    expect(
      data.groups.map(({ key, currentName }) => [key, currentName]).sort(),
    ).toEqual([
      ["account:target", "bad_name"],
      ["guest:ABCD2345:Wasmo", "Wasmo"],
    ]);
  });

  it("dismisses a guest group and force renames an account", async () => {
    expect(
      await actions.dismiss(event("admin", { key: "guest:ABCD2345:Wasmo" })),
    ).toEqual({ done: "dismissed", count: 1 });
    const renamed = (await actions.rename(
      event("admin", { key: "account:target" }),
    )) as { done: string; username: string };
    expect(renamed.done).toBe("renamed");
    expect(renamed.username).toMatch(/^ciyaaryahan_[a-z0-9]{6}$/);
    expect(await resolveProfile(store.env.DB, "bad_name")).toEqual({
      kind: "missing",
    });
    expect(
      store.sql
        .prepare(
          "SELECT operator_user_id, action, report_count FROM moderation_action ORDER BY id",
        )
        .all(),
    ).toEqual([
      { operator_user_id: "admin", action: "dismiss", report_count: 1 },
      { operator_user_id: "admin", action: "rename", report_count: 1 },
    ]);
    expect((await load(event("admin"))) as unknown).toEqual({ groups: [] });
  });

  it("rejects malformed keys, guest renames and missing accounts", async () => {
    for (const [action, key, status] of [
      [actions.dismiss, "nope", 400],
      [actions.rename, "guest:ABCD2345:Wasmo", 400],
      [actions.rename, "account:nobody", 404],
    ] as const) {
      expect(await action(event("admin", { key }))).toMatchObject({ status });
    }
  });
});
