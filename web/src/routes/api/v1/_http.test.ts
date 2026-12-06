// @vitest-environment node
import type { RequestHandler, RequestEvent } from "@sveltejs/kit";
import {
  accountEndpoints,
  meEndpoints,
  responseFixtures,
} from "@shaxda/shared/api";
import { expect, it, vi } from "vitest";
import { route } from "./_http";

function invoke(handler: RequestHandler, request: Request) {
  return handler({
    request,
    url: new URL(request.url),
    params: {},
  } as RequestEvent);
}
it("rejects malformed JSON, repeated query keys and additional input before running a mutation", async () => {
  const save = vi.fn(async () => responseFixtures.register);
  const handler = route(accountEndpoints[0], save);
  for (const [suffix, body, type] of [
    ["", "{", "application/json"],
    ["", "{}", "text/plain"],
    ["?limit=1&limit=1", "{}", "application/json"],
    [
      "",
      JSON.stringify({
        ...responseFixtures.register,
        avatarMode: "initial",
        userId: "other",
      }),
      "application/json",
    ],
  ]) {
    const response = await invoke(
      handler,
      new Request("https://local.test/api/v1/me/registration" + suffix, {
        method: "POST",
        body,
        headers: { "content-type": type! },
      }),
    );
    expect(response.status).toBe(400);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(await response.json()).toEqual({
      error: { code: "invalid-request" },
    });
  }
  expect(save).not.toHaveBeenCalled();
});
it("validates nested output and returns a private 503 for corrupt output or failed storage", async () => {
  const request = new Request("https://local.test/api/v1/me");
  for (const load of [
    async () => ({
      ...responseFixtures.me,
      settings: { ...responseFixtures.me.settings, userId: "private" },
    }),
    async () => {
      throw new Error("storage diagnostic");
    },
  ]) {
    const response = await invoke(route(meEndpoints[0], load), request);
    expect(response.status).toBe(503);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(await response.json()).toEqual({
      error: { code: "service-unavailable" },
    });
  }
});
