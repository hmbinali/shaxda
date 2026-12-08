// @vitest-environment node
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { parseSetCookieHeader } from "better-auth/cookies";
import { verifyIdentityTicket } from "@shaxda/shared/identity";
import { onlineIdentityTicketResponseSchema } from "@shaxda/shared";
import { handle } from "../../../hooks.server";
import { getAuth } from "$lib/server/auth";
import { resolveAccountSession } from "$lib/server/auth/deletion";
import { base64url } from "$lib/server/auth/native";
import { POST as ticket } from "../../api/online/identity/+server";
import { GET as start } from "./apple/+server";
import { GET as finish } from "./return/+server";
import { POST as exchange } from "./exchange/+server";

vi.mock("better-auth/adapters/drizzle", async () => {
  const { memoryAdapter } = await import("better-auth/adapters/memory");
  return {
    drizzleAdapter: () =>
      memoryAdapter({ user: [], session: [], account: [], verification: [] }),
  };
});
const { setCookie } = vi.hoisted(() => ({ setCookie: vi.fn() }));
vi.mock("$app/server", () => ({
  getRequestEvent: () => ({ cookies: { set: setCookie } }),
}));

const origin = "https://shaxda.test";
let env: App.Platform["env"];
let keys: CryptoKeyPair;
let jwk: JsonWebKey;
let browserToken: string;
let pendingDueAt: number | null;
const nonce = "local-nonce";
async function signToken(
  provider: "google" | "apple",
  audience: string,
  subject = "fixture",
  claims: Record<string, unknown> = {},
) {
  const now = Math.floor(Date.now() / 1000);
  const hash = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(nonce),
  );
  const payload = {
    iss:
      provider === "apple"
        ? "https://appleid.apple.com"
        : "https://accounts.google.com",
    sub: subject,
    email: subject + "@example.invalid",
    email_verified: true,
    iat: now,
    exp: now + 300,
    aud: audience,
    nonce: Buffer.from(hash).toString("hex"),
    ...claims,
  };
  const input = [{ alg: "RS256", kid: "local" }, payload]
    .map((x) => Buffer.from(JSON.stringify(x)).toString("base64url"))
    .join(".");
  return (
    input +
    "." +
    base64url(
      new Uint8Array(
        await crypto.subtle.sign(
          "RSASSA-PKCS1-v1_5",
          keys.privateKey,
          new TextEncoder().encode(input),
        ),
      ),
    )
  );
}
beforeAll(async () => {
  keys = await crypto.subtle.generateKey(
    {
      name: "RSASSA-PKCS1-v1_5",
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: "SHA-256",
    },
    false,
    ["sign", "verify"],
  );
  jwk = await crypto.subtle.exportKey("jwk", keys.publicKey);
});
beforeEach(async () => {
  pendingDueAt = null;
  setCookie.mockClear();
  const db = {
    prepare: () => ({
      bind: () => ({
        first: async () => ({
          deleted_at: null,
          deletion_due_at: pendingDueAt,
        }),
      }),
    }),
  };
  env = {
    DB: db as unknown as App.Platform["env"]["DB"],
    AUTH_BASE_URL: origin,
    GOOGLE_CLIENT_ID: "web",
    GOOGLE_CLIENT_SECRET: "fixture",
    GOOGLE_NATIVE_AUDIENCES: "native, second",
    APPLE_CLIENT_SECRET: "fixture",
    BETTER_AUTH_SECRET: "local-test-secret-at-least-32-bytes-long",
    ONLINE_IDENTITY_SECRET: "local-fixture-identity-signing-key",
  };
  browserToken = await signToken("apple", "app.shaxda.play.signin");
  vi.stubGlobal("fetch", async (input: RequestInfo | URL) => {
    const url = input instanceof Request ? input.url : String(input);
    if (url === "https://oauth2.googleapis.com/token") {
      return Response.json({
        access_token: "fixture",
        token_type: "Bearer",
        id_token: await signToken("google", "web"),
      });
    }
    if (url === "https://appleid.apple.com/auth/token")
      return Response.json({
        access_token: "fixture",
        token_type: "Bearer",
        id_token: browserToken,
      });
    if (
      [
        "https://www.googleapis.com/oauth2/v3/certs",
        "https://appleid.apple.com/auth/keys",
      ].includes(url)
    )
      return Response.json({ keys: [{ ...jwk, kid: "local", alg: "RS256" }] });
    throw new Error("Unexpected provider URL");
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

async function social(
  provider: "google" | "apple",
  aud: string,
  headers: Record<string, string> = {},
  subject?: string,
) {
  return getAuth(env).handler(
    new Request(origin + "/api/auth/sign-in/social", {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: JSON.stringify({
        provider,
        idToken: {
          token: await signToken(provider, aud, subject),
          ...(provider === "apple" ? { nonce } : {}),
        },
      }),
    }),
  );
}
describe("native ID tokens and web sessions", () => {
  it("resolves only the bearer alongside cookies and keeps a rolling refresh out of the native cookie jar", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const web = await social("google", "web", {}, "web-player");
    const native = await social("google", "native");
    const authorization = "Bearer " + native.headers.get("set-auth-token");
    const cookie =
      web.headers.getSetCookie()[0].split(";")[0] +
      "; shaxda-mobile-delete-reauth=opaque";
    const original = await resolveAccountSession(
      env,
      new Headers({ authorization }),
    );
    vi.setSystemTime(Date.now() + 2 * 86400_000);
    setCookie.mockClear();
    const headers = new Headers({ authorization, cookie });
    const refreshed = await resolveAccountSession(env, headers);
    expect(refreshed?.user.id).toBe(original?.user.id);
    expect(refreshed!.session.expiresAt.getTime()).toBeGreaterThan(
      original!.session.expiresAt.getTime(),
    );
    expect(headers.get("cookie")).toBe(cookie);
    expect(setCookie).not.toHaveBeenCalled();
    expect(
      await resolveAccountSession(
        env,
        new Headers({ authorization: "Bearer expired", cookie }),
      ),
    ).toBeNull();
    const fromWeb = await resolveAccountSession(env, new Headers({ cookie }));
    expect(fromWeb?.user.id).not.toBe(original?.user.id);
    expect(setCookie).toHaveBeenCalled();
  });
  it("keeps the existing Google browser redirect and cookie sign-in", async () => {
    const auth = getAuth(env);
    const started = await auth.handler(
      new Request(origin + "/api/auth/sign-in/social", {
        method: "POST",
        headers: { "content-type": "application/json", origin },
        body: JSON.stringify({
          provider: "google",
          callbackURL: origin + "/account",
        }),
      }),
    );
    const provider = new URL((await started.json()).url);
    expect(provider.searchParams.get("client_id")).toBe("web");
    const callback = new URL(provider.searchParams.get("redirect_uri")!);
    callback.searchParams.set("state", provider.searchParams.get("state")!);
    callback.searchParams.set("code", "provider-code");
    const result = await auth.handler(
      new Request(callback, {
        headers: { cookie: started.headers.getSetCookie()[0].split(";")[0] },
      }),
    );
    expect(result.headers.get("location")).toBe(origin + "/account");
    const headers = new Headers({
      cookie: result.headers
        .getSetCookie()
        .map((cookie) => cookie.split(";")[0])
        .join("; "),
    });
    expect((await resolveAccountSession(env, headers))?.user.name).toMatch(
      /^pending_/,
    );
  });
  it.each(["web", "native", "second"])(
    "accepts Google audience %s",
    async (aud) => {
      expect((await social("google", aud)).status).toBe(200);
    },
  );
  it.each(["app.shaxda.play", "app.shaxda.play.signin"])(
    "accepts Apple audience %s",
    async (aud) => {
      expect((await social("apple", aud)).status).toBe(200);
    },
  );
  it.each(["google", "apple"] as const)(
    "refuses a foreign %s audience",
    async (provider) => {
      expect((await social(provider, "other")).status).toBe(401);
    },
  );
  it.each([
    ["no nonce", undefined],
    ["an empty nonce", ""],
  ])("refuses an Apple ID token with %s", async (_, supplied) => {
    // The token carries no nonce claim either, so only Shaxda's guard can
    // refuse it: Better Auth checks the nonce only when one is supplied.
    const response = await getAuth(env).handler(
      new Request(origin + "/api/auth/sign-in/social", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          provider: "apple",
          idToken: {
            token: await signToken("apple", "app.shaxda.play", "fixture", {
              nonce: undefined,
            }),
            ...(supplied === undefined ? {} : { nonce: supplied }),
          },
        }),
      }),
    );
    expect(response.status).toBe(400);
    expect(response.headers.get("set-auth-token")).toBeNull();
    expect(response.headers.getSetCookie()).toEqual([]);
  });
  it("resolves cookie and originless bearer sessions to one owner and mints a scoped ticket", async () => {
    const response = await social("google", "web");
    const bearer = response.headers.get("set-auth-token")!;
    const cookie = response.headers.getSetCookie()[0].split(";")[0];
    const fromCookie = await resolveAccountSession(
      env,
      new Headers({ cookie }),
    );
    const headers = new Headers({
      authorization: "Bearer " + bearer,
      "content-type": "application/json",
    });
    const owner = await resolveAccountSession(env, headers);
    expect(owner?.user.name).toMatch(/^pending_/);
    expect(owner?.user.id).toBe(fromCookie?.user.id);
    // Registration is L5's operation. Supply the same confirmed owner snapshot
    // its guarded database mutation makes visible to the identity route.
    for (const action of ["create", "join", "reconnect"] as const) {
      const room = action === "create" ? {} : { roomCode: "ABCDEFGH" };
      const minted = await ticket({
        request: new Request(origin + "/api/online/identity", {
          method: "POST",
          headers,
          body: JSON.stringify({ action, ...room }),
        }),
        locals: { ...owner, user: { ...owner?.user, username: "fixture" } },
        platform: { env },
      } as Parameters<typeof ticket>[0]);
      expect(minted.status).toBe(200);
      const issued = onlineIdentityTicketResponseSchema.parse(
        await minted.json(),
      );
      const verified = await verifyIdentityTicket(
        issued.ticket,
        [env.ONLINE_IDENTITY_SECRET!],
        { allowedActions: [action], ...room },
        Date.now(),
      );
      expect(verified).toMatchObject({
        ok: true,
        payload: {
          action,
          ...room,
          userId: owner!.user.id,
          iat: issued.expiresAt - 90_000,
          exp: issued.expiresAt,
        },
      });
    }
    expect(
      (await social("google", "web", { origin: "https://other.test", cookie }))
        .status,
    ).toBe(403);
    const authorization = "Bearer " + bearer;
    expect((await social("google", "native", { authorization })).status).toBe(
      200,
    );
    const different = await social(
      "google",
      "native",
      { authorization },
      "other",
    );
    expect(different.status).toBe(403);
    expect(await different.json()).toMatchObject({ code: "differentAccount" });
  });
});

type StartEvent = Parameters<typeof start>[0];
const verifier = base64url(crypto.getRandomValues(new Uint8Array(32)));
async function browserFlow() {
  const challenge = base64url(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)),
    ),
  );
  const url = new URL(origin + "/auth/native/apple?challenge=" + challenge);
  const response = await start({
    platform: { env },
    url,
    request: new Request(url),
  } as StartEvent);
  const apple = new URL(response.headers.get("location")!);
  expect(apple.origin).toBe("https://appleid.apple.com");
  expect(apple.searchParams.get("client_id")).toBe("app.shaxda.play.signin");
  const cookie = response.headers.getSetCookie()[0].split(";")[0];
  const callback = apple.searchParams.get("redirect_uri")!;
  const form = await getAuth(env).handler(
    new Request(callback, {
      method: "POST",
      headers: { origin: "https://appleid.apple.com", cookie },
      body: new URLSearchParams({
        code: "provider-code",
        state: apple.searchParams.get("state")!,
      }),
    }),
  );
  const completed = await getAuth(env).handler(
    new Request(form.headers.get("location")!, { headers: { cookie } }),
  );
  const location = completed.headers.get("location")!;
  expect(new URL(location).searchParams.get("challenge")).toBe(challenge);
  const jar = parseSetCookieHeader(completed.headers.get("set-cookie")!);
  const token = completed.headers.get("set-auth-token");
  expect(token).toBeTruthy();
  const headers = new Headers({
    cookie: completed.headers
      .getSetCookie()
      .map((x) => x.split(";")[0])
      .join("; "),
  });
  const session = await resolveAccountSession(env, headers);
  const cookies = {
    get: (name: string) => jar.get(name)?.value,
    delete: (name: string) => jar.delete(name),
  };
  const event = {
    url: new URL(location),
    request: new Request(location, { headers }),
    platform: { env },
    cookies,
    locals: { user: session?.user, session: session?.session },
  } as unknown as Parameters<typeof finish>[0];
  const noProof = {
    ...event.cookies,
    get: (name: string) =>
      name.includes("apple-return") ? undefined : cookies.get(name),
  };
  expect(
    (await finish({ ...event, cookies: noProof })).headers.get("location"),
  ).toBe("shaxda://auth?error=failed");
  const altered = new URL(location);
  altered.searchParams.set("challenge", verifier);
  expect(
    (await finish({ ...event, url: altered })).headers.get("location"),
  ).toBe("shaxda://auth?error=failed");
  const result = await finish(event);
  expect(result.headers.get("cache-control")).toBe("no-store");
  const link = new URL(result.headers.get("location")!);
  expect(link.host).toBe("auth");
  expect(link.protocol).toBe("shaxda:");
  expect([...link.searchParams.keys()]).toEqual(["code"]);
  expect(link.href).not.toContain(token);
  expect(
    jar.has((await getAuth(env).$context).authCookies.sessionToken.name),
  ).toBe(false);
  return { code: link.searchParams.get("code")!, token };
}
async function redeem(
  code: string,
  secret: unknown,
  bearer?: string,
  extra: Record<string, string> = {},
) {
  const headers = new Headers({ "content-type": "application/json", ...extra });
  if (bearer) headers.set("authorization", "Bearer " + bearer);
  const original = await resolveAccountSession(env, headers);
  return exchange({
    request: new Request(origin + "/auth/native/exchange", {
      method: "POST",
      headers,
      body: JSON.stringify({ code, verifier: secret }),
    }),
    platform: { env },
    locals: { user: original?.user ?? null },
  } as Parameters<typeof exchange>[0]);
}
describe("Android Apple browser handoff", () => {
  it.each([
    ["same", 200],
    ["different", 403],
    ["expired", 401],
  ] as const)(
    "binds a returning Apple session to the %s bearer owner",
    async (kind, status) => {
      const signedIn = await social(
        "apple",
        "app.shaxda.play",
        {},
        kind === "different" ? "other" : "fixture",
      );
      const bearer =
        kind === "expired"
          ? "expired"
          : signedIn.headers.get("set-auth-token")!;
      const { code, token } = await browserFlow();
      const result = await redeem(code, verifier, bearer);
      expect(result.status).toBe(status);
      expect(await result.json()).toEqual(
        kind === "same" ? { token } : { error: "differentAccount" },
      );
      expect((await redeem(code, verifier)).status).toBe(400);
    },
  );
  it("refuses a malformed challenge", async () => {
    expect(
      (
        await start({
          platform: { env },
          url: new URL(origin + "/auth/native/apple?challenge=x"),
        } as StartEvent)
      ).status,
    ).toBe(400);
  });
  it("sends a declined provider callback back to the app without a token", async () => {
    const url = new URL(origin + "/auth/native/apple?challenge=" + verifier);
    const started = await start({
      platform: { env },
      url,
      request: new Request(url),
    } as StartEvent);
    const provider = new URL(started.headers.get("location")!);
    const callback = new URL(provider.searchParams.get("redirect_uri")!);
    callback.searchParams.set("state", provider.searchParams.get("state")!);
    callback.searchParams.set("error", "access_denied");
    const declined = await getAuth(env).handler(
      new Request(callback, {
        headers: { cookie: started.headers.getSetCookie()[0].split(";")[0] },
      }),
    );
    const target = new URL(declined.headers.get("location")!);
    expect(target.pathname).toBe("/auth/native/return");
    const result = await finish({
      url: target,
      platform: { env },
      locals: { session: null },
    } as Parameters<typeof finish>[0]);
    expect(result.headers.get("location")).toBe("shaxda://auth?error=failed");
    expect(await (await redeem("x".repeat(43), verifier)).json()).toEqual({
      error: "invalid_code",
    });
  });
  it("refuses a cross-origin exchange without consuming the code", async () => {
    const { code, token } = await browserFlow();
    for (const foreign of ["https://other.test", "null"]) {
      const refused = await redeem(code, verifier, undefined, {
        origin: foreign,
      });
      expect(refused.status).toBe(403);
      expect(refused.headers.get("cache-control")).toBe("no-store");
    }
    const same = await redeem(code, verifier, undefined, { origin });
    expect(same.status).toBe(200);
    expect(await same.json()).toEqual({ token });
  });
  it("redeems just once and keeps the signed bearer valid", async () => {
    const { code, token } = await browserFlow();
    const responses = await Promise.all([
      redeem(code, verifier),
      redeem(code, verifier),
    ]);
    expect(responses.map((r) => r.status).sort()).toEqual([200, 400]);
    const success = responses.find((r) => r.ok)!;
    expect(success.headers.get("cache-control")).toBe("no-store");
    expect(await success.json()).toEqual({ token });
    expect(
      await resolveAccountSession(
        env,
        new Headers({ authorization: "Bearer " + token }),
      ),
    ).toBeTruthy();
  });
  it.each([null, "A".repeat(43)])(
    "consumes the code even on a wrong verifier",
    async (wrong) => {
      const { code } = await browserFlow();
      for (const attempt of [wrong, verifier]) {
        const result = await redeem(code, attempt);
        expect(result.status).toBe(400);
        expect(await result.json()).toEqual({ error: "invalid_code" });
      }
    },
  );
  it.each([60_000, 60_001])(
    "expires after %i milliseconds",
    async (elapsed) => {
      vi.useFakeTimers({ toFake: ["Date"] });
      const { code } = await browserFlow();
      vi.setSystemTime(Date.now() + elapsed);
      expect((await redeem(code, verifier)).status).toBe(400);
    },
  );
});

it("passes the verified pending owner to just the permitted mobile account operations", async () => {
  const signedIn = await social("google", "native");
  const headers = new Headers({
    authorization: "Bearer " + signedIn.headers.get("set-auth-token"),
  });
  pendingDueAt = Date.now() + 7 * 86400_000;
  const owner = await resolveAccountSession(env, headers);
  expect(owner?.dueAt).toBe(pendingDueAt);
  for (const [method, path, access] of [
    ["GET", "/auth/native/return", "owner"],
    ["GET", "/api/v1/me", "owner"],
    ["GET", "/api/v1/me/deletion", "owner"],
    ["POST", "/api/v1/me/deletion", "owner"],
    ["POST", "/api/v1/me/deletion/cancel", "owner"],
    // Every /api/v1 route applies its own pending-deletion guard.
    ["GET", "/api/v1/me/deletion/cancel", "owner"],
    ["PATCH", "/api/v1/me/deletion", "owner"],
    ["GET", "/api/v1/history", "owner"],
    ["GET", "/history", "redirect"],
    ["POST", "/api/online/identity", "blocked"],
  ]) {
    const url = new URL(path, origin);
    const event = {
      url,
      request: new Request(url, { method, headers }),
      route: { id: path },
      platform: { env },
      locals: {},
    } as Parameters<typeof handle>[0]["event"];
    const resolve = vi.fn(async () => new Response(null));
    const result = await handle({ event, resolve });
    if (access === "blocked" || access === "redirect") {
      expect(result.status).toBe(access === "blocked" ? 403 : 303);
      expect(resolve).not.toHaveBeenCalled();
    } else {
      expect(resolve).toHaveBeenCalledOnce();
      expect(event.locals).toMatchObject({
        session: access === "owner" ? { id: owner!.session.id } : null,
        user: access === "owner" ? { id: owner!.user.id } : null,
        pendingDeletion: { dueAt: pendingDueAt },
      });
    }
  }
});

it("mints an identity ticket again once the owner cancels deletion", async () => {
  const signedIn = await social("google", "native");
  const headers = new Headers({
    authorization: "Bearer " + signedIn.headers.get("set-auth-token"),
    "content-type": "application/json",
  });
  async function request() {
    const url = new URL("/api/online/identity", origin);
    const event = {
      url,
      request: new Request(url, {
        method: "POST",
        headers,
        body: JSON.stringify({ action: "create" }),
      }),
      route: { id: "/api/online/identity" },
      platform: { env },
      locals: {},
    } as Parameters<typeof handle>[0]["event"];
    // Registration is L5's operation; supply its confirmed username.
    const resolve = vi.fn(async () =>
      ticket({
        ...event,
        locals: {
          ...event.locals,
          user: { ...event.locals.user!, username: "fixture" },
        },
      } as Parameters<typeof ticket>[0]),
    );
    return { response: await handle({ event, resolve }), resolve, event };
  }
  pendingDueAt = Date.now() + 7 * 86400_000;
  const pending = await request();
  expect(pending.response.status).toBe(403);
  expect(await pending.response.json()).toEqual({
    error: "account-pending-deletion",
  });
  expect(pending.resolve).not.toHaveBeenCalled();
  // A cancel clears deletion_due_at; the same owner is active again.
  pendingDueAt = null;
  const cancelled = await request();
  expect(cancelled.event.locals.pendingDeletion).toBeUndefined();
  expect(cancelled.response.status).toBe(200);
  const issued = onlineIdentityTicketResponseSchema.parse(
    await cancelled.response.json(),
  );
  expect(
    await verifyIdentityTicket(
      issued.ticket,
      [env.ONLINE_IDENTITY_SECRET!],
      { allowedActions: ["create"] },
      Date.now(),
    ),
  ).toMatchObject({
    ok: true,
    payload: { action: "create", usernameSnapshot: "fixture" },
  });
});
