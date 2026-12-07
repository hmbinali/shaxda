import type { RequestEvent } from "@sveltejs/kit";
import { expect, it, vi } from "vitest";
import { handle } from "../../../hooks.server";
import { resolveAccountSession } from "$lib/server/auth/deletion";
vi.mock("$lib/server/auth/deletion", () => ({
  resolveAccountSession: vi.fn(),
  accountDeletePath: "/account/delete",
}));
function event(path: string, headers = {}) {
  return {
    route: { id: path },
    request: new Request("https://local.test" + path, { headers }),
    platform: { env: {} },
    locals: {},
  } as RequestEvent;
}
it.each([
  "/api/v1/leaderboard",
  "/api/v1/leaderboard/active",
  "/api/v1/leaderboard/points",
])("bypasses session resolution for GET %s with credentials", async (path) => {
  const e = event(path, {
    Authorization: "Bearer fixture",
    Cookie: "test=1",
  });
  await handle({ event: e, resolve: vi.fn() });
  expect(e.locals).toMatchObject({
    user: null,
    session: null,
    sessionIndependentLeaderboard: true,
  });
  expect(resolveAccountSession).not.toHaveBeenCalled();
});
it("contains session lookup failures on v1 and preserves web error handling", async () => {
  vi.mocked(resolveAccountSession).mockRejectedValue(
    new Error("lookup failed"),
  );
  const resolve = vi.fn();
  const response = await handle({
    event: event("/api/v1/leaderboard/me"),
    resolve,
  });
  expect(response.status).toBe(503);
  expect(response.headers.get("cache-control")).toBe("private, no-store");
  expect(await response.json()).toEqual({
    error: { code: "service-unavailable" },
  });
  await expect(handle({ event: event("/history"), resolve })).rejects.toThrow(
    "lookup failed",
  );
  expect(resolve).not.toHaveBeenCalled();
});

it("keeps the verified pending owner available to v1 deletion handlers", async () => {
  const e = event("/api/v1/me/deletion");
  vi.mocked(resolveAccountSession).mockResolvedValueOnce({
    dueAt: 1000,
    session: { id: "local-session", userId: "local-owner" },
    user: { id: "local-owner" },
  } as NonNullable<Awaited<ReturnType<typeof resolveAccountSession>>>);
  const resolve = vi.fn().mockResolvedValue(new Response());
  await handle({ event: e, resolve });
  expect(resolve).toHaveBeenCalledWith(e);
  expect(e.locals).toMatchObject({
    pendingDeletion: { dueAt: 1000 },
    session: { userId: "local-owner" },
    user: { id: "local-owner" },
  });
});
