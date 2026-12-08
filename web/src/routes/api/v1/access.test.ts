// @vitest-environment node
import type { RequestHandler } from "@sveltejs/kit";
import {
  endpoints,
  periodPointsRequest,
  responseFixtures,
} from "@shaxda/shared/api";
import { afterAll, beforeAll, expect, it } from "vitest";
import { testStore } from "./_test-store";

const modules = import.meta.glob<Partial<Record<string, RequestHandler>>>(
  "./**/+server.ts",
  { eager: true },
);
const cases = endpoints.flatMap((endpoint) => {
  const path = endpoint.path.replace("/api/v1", "").replace(/:(\w+)/g, "[$1]");
  const handler = modules["." + path + "/+server.ts"]?.[endpoint.method];
  if (handler) return [{ endpoint, handler }];
  throw new Error("Missing v1 handler for " + endpoint.id);
});
const mutationBodies: Record<string, unknown> = {
  register: { ...responseFixtures.register, avatarMode: "initial" },
  changeUsername: responseFixtures.changeUsername,
  changeAvatar: { avatarMode: "initial" },
  requestDeletion: { confirm: "board_test", acknowledge: "on" },
  cancelDeletion: {},
  equipCosmetics: responseFixtures.equipCosmetics.equipped,
  reportPlayer: {
    target: { kind: "account", username: "cali" },
    context: "profile",
    reason: "name",
  },
  setBlock: { blocked: true },
};
let store: ReturnType<typeof testStore>;
let pending: string;
let incomplete: string;
beforeAll(() => {
  store = testStore();
  store.account("pending", "board_test");
  store.account("incomplete");
  store.sql.exec(
    "UPDATE user SET deletion_requested_at=1,deletion_due_at=2 WHERE id='pending'",
  );
  pending = store.session("pending");
  incomplete = store.session("incomplete");
});
afterAll(() => store.sql.close());

it.each(cases)(
  "checks the registry access and request errors for $endpoint.id",
  async ({ endpoint, handler }) => {
    const params: Record<string, string> = {};
    if (endpoint.path.includes(":id"))
      params.id = responseFixtures.matchDetail.match.id;
    if (endpoint.path.includes(":username"))
      params.username = responseFixtures.register.username;
    const path = endpoint.path.replace(
      /:(\w+)/g,
      (_, key: string) => params[key]!,
    );
    const options = {
      method: endpoint.method,
      params,
      body: mutationBodies[endpoint.id],
    };
    async function check(url: string, code: string, cookie?: string) {
      const error = endpoint.errors.find((entry) => entry.code === code);
      expect(error).toBeDefined();
      const response = await store.call(handler, url, { ...options, cookie });
      expect(response.status).toBe(error!.status);
      expect(await response.json()).toEqual({ error: { code } });
      expect(response.headers.get("cache-control")).toBe("private, no-store");
    }
    await check(path + "?userId=other", "invalid-request");
    const has = (code: string) =>
      endpoint.errors.some((entry) => entry.code === code);
    const validPath =
      endpoint.request === periodPointsRequest ? path + "?period=day" : path;
    if (has("signed-out")) await check(validPath, "signed-out");
    if (has("incomplete-account"))
      await check(validPath, "incomplete-account", incomplete);
    if (has("account-pending-deletion"))
      await check(validPath, "account-pending-deletion", pending);
  },
);
