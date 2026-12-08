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
import { symmetricEncrypt } from "better-auth/crypto";
import { handle } from "../../../hooks.server";
import { getAuth } from "$lib/server/auth";
import { openAppleToken, sealAppleToken } from "$lib/server/auth/apple";
import { base64url } from "$lib/server/auth/native";
import { createAuthOptions } from "$lib/server/auth/options";
import { POST as grant } from "./apple/grant/+server";

vi.mock("better-auth/adapters/drizzle", async () => {
  const { memoryAdapter } = await import("better-auth/adapters/memory");
  return {
    drizzleAdapter: () =>
      memoryAdapter({ user: [], session: [], account: [], verification: [] }),
  };
});
vi.mock("$app/server", () => ({
  getRequestEvent: () => ({ cookies: { set: vi.fn() } }),
}));

const origin = "https://shaxda.test";
const secret = "local-test-secret-at-least-32-bytes-long";
const nonce = "local-nonce";
let env: App.Platform["env"];
let keys: CryptoKeyPair;
let jwk: JsonWebKey;
let apple: { status: number; aud: string; sub: string };
let exchanged: URLSearchParams[];
let info: ReturnType<typeof vi.spyOn>;
let warn: ReturnType<typeof vi.spyOn>;

async function signToken(
  issuer: string,
  audience: string,
  subject: string,
  claims: Record<string, unknown> = {},
) {
  const now = Math.floor(Date.now() / 1000);
  const hash = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(nonce),
  );
  const input = [
    { alg: "RS256", kid: "local" },
    {
      iss: issuer,
      sub: subject,
      email: subject + "@example.invalid",
      email_verified: true,
      iat: now,
      exp: now + 300,
      aud: audience,
      nonce: Buffer.from(hash).toString("hex"),
      ...claims,
    },
  ]
    .map((part) => Buffer.from(JSON.stringify(part)).toString("base64url"))
    .join(".");
  const signature = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    keys.privateKey,
    new TextEncoder().encode(input),
  );
  return input + "." + base64url(new Uint8Array(signature));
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

beforeEach(() => {
  apple = { status: 200, aud: "app.shaxda.play", sub: "apple-owner" };
  exchanged = [];
  env = {
    DB: {
      prepare: () => ({
        bind: () => ({
          first: async () => ({ deleted_at: null, deletion_due_at: null }),
        }),
      }),
    } as unknown as App.Platform["env"]["DB"],
    AUTH_BASE_URL: origin,
    GOOGLE_CLIENT_ID: "web",
    GOOGLE_CLIENT_SECRET: "fixture",
    GOOGLE_NATIVE_AUDIENCES: "native",
    APPLE_CLIENT_SECRET: "service-secret",
    APPLE_NATIVE_CLIENT_SECRET: "native-secret",
    BETTER_AUTH_SECRET: secret,
  };
  vi.stubGlobal(
    "fetch",
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = input instanceof Request ? input.url : String(input);
      if (url === "https://appleid.apple.com/auth/token") {
        exchanged.push(new URLSearchParams(String(init?.body)));
        if (apple.status !== 200)
          return Response.json({ error: "invalid_grant" }, { status: 400 });
        return Response.json({
          access_token: "apple-access",
          token_type: "Bearer",
          expires_in: 3600,
          refresh_token: "apple-refresh",
          id_token: await signToken(
            "https://appleid.apple.com",
            apple.aud,
            apple.sub,
            { nonce: undefined },
          ),
        });
      }
      if (
        [
          "https://appleid.apple.com/auth/keys",
          "https://www.googleapis.com/oauth2/v3/certs",
        ].includes(url)
      )
        return Response.json({
          keys: [{ ...jwk, kid: "local", alg: "RS256" }],
        });
      throw new Error("Unexpected provider URL");
    },
  );
  info = vi.spyOn(console, "info").mockImplementation(() => {});
  warn = vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function signIn(provider: "apple" | "google", subject: string) {
  const response = await getAuth(env).handler(
    new Request(origin + "/api/auth/sign-in/social", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        provider,
        idToken: {
          token: await signToken(
            provider === "apple"
              ? "https://appleid.apple.com"
              : "https://accounts.google.com",
            provider === "apple" ? "app.shaxda.play" : "native",
            subject,
          ),
          ...(provider === "apple" ? { nonce } : {}),
        },
      }),
    }),
  );
  expect(response.status).toBe(200);
  const { user } = (await response.json()) as { user: { id: string } };
  return {
    userId: user.id,
    authorization: "Bearer " + response.headers.get("set-auth-token"),
  };
}

async function post(
  headers: Record<string, string>,
  body: unknown = { authorizationCode: "single-use-code" },
) {
  const url = new URL("/auth/native/apple/grant", origin);
  const event = {
    url,
    request: new Request(url, {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
    route: { id: "/auth/native/apple/grant" },
    platform: { env },
    locals: {},
  } as Parameters<typeof handle>[0]["event"];
  return handle({
    event,
    resolve: () => grant(event as Parameters<typeof grant>[0]),
  });
}

async function appleRow(userId: string) {
  const accounts = await (
    await getAuth(env).$context
  ).internalAdapter.findAccounts(userId);
  return accounts.find((account) => account.providerId === "apple")!;
}

function logged() {
  return [...info.mock.calls, ...warn.mock.calls].filter(
    ([event]) => event === "appleToken",
  );
}

async function expectRefused(response: Response, status: number) {
  expect(response.status).toBe(status);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(await response.json()).toEqual({ error: "grant_failed" });
}

describe("POST /auth/native/apple/grant", () => {
  it("exchanges the code as the app, checks the sub and stores only the sealed refresh token", async () => {
    const { userId, authorization } = await signIn("apple", "apple-owner");
    const response = await post({ authorization });
    expect(response.status).toBe(204);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(exchanged.map((form) => Object.fromEntries(form))).toEqual([
      {
        client_id: "app.shaxda.play",
        client_secret: "native-secret",
        grant_type: "authorization_code",
        code: "single-use-code",
      },
    ]);
    const row = await appleRow(userId);
    expect(await openAppleToken(secret, row.refreshToken)).toEqual({
      c: "app.shaxda.play",
      t: "apple-refresh",
    });
    expect(row).toMatchObject({
      accessToken: null,
      idToken: null,
      accessTokenExpiresAt: null,
      refreshTokenExpiresAt: null,
    });
    expect(logged()).toEqual([["appleToken", { outcome: "stored" }]]);
  });

  it("refuses without a bearer, from a foreign Origin, and for a malformed body", async () => {
    const { userId, authorization } = await signIn("apple", "apple-owner");
    await expectRefused(await post({}), 401);
    await expectRefused(
      await post({ authorization: "Bearer not-a-session" }),
      401,
    );
    await expectRefused(
      await post({ authorization, origin: "https://other.test" }),
      403,
    );
    for (const body of [
      {},
      { code: "x" },
      { authorizationCode: "" },
      { authorizationCode: "x".repeat(513) },
      { authorizationCode: "x", userId: "someone" },
      "not json",
    ])
      await expectRefused(await post({ authorization }, body), 400);
    await expectRefused(
      await post({ authorization, "content-type": "text/plain" }),
      400,
    );
    expect(exchanged).toEqual([]);
    expect((await appleRow(userId)).refreshToken).toBeNull();
    expect(logged()).toEqual([]);
  });

  it("stores nothing when the code belongs to another Apple ID or the account has none", async () => {
    const owner = await signIn("apple", "apple-owner");
    apple.sub = "someone-else";
    await expectRefused(
      await post({ authorization: owner.authorization }),
      403,
    );
    expect((await appleRow(owner.userId)).refreshToken).toBeNull();

    const google = await signIn("google", "google-only");
    await expectRefused(
      await post({ authorization: google.authorization }),
      403,
    );
    expect(logged()).toEqual([
      ["appleToken", { outcome: "sub-mismatch" }],
      ["appleToken", { outcome: "sub-mismatch" }],
    ]);
    // The Google-only account never reaches Apple.
    expect(exchanged).toHaveLength(1);
  });

  it("answers 502 for a replayed code, a Services ID token or a missing secret, keeping any earlier token", async () => {
    const { userId, authorization } = await signIn("apple", "apple-owner");
    expect((await post({ authorization })).status).toBe(204);
    const stored = (await appleRow(userId)).refreshToken;

    apple.status = 400;
    await expectRefused(await post({ authorization }), 502);
    apple.status = 200;
    apple.aud = "app.shaxda.play.signin";
    await expectRefused(await post({ authorization }), 502);
    apple.aud = "app.shaxda.play";
    env.APPLE_NATIVE_CLIENT_SECRET = " ";
    await expectRefused(await post({ authorization }), 502);

    expect((await appleRow(userId)).refreshToken).toBe(stored);
    expect(exchanged).toHaveLength(3);
    expect(logged()).toEqual([
      ["appleToken", { outcome: "stored" }],
      ["appleToken", { outcome: "exchange-failed" }],
      ["appleToken", { outcome: "exchange-failed" }],
      ["appleToken", { outcome: "exchange-failed" }],
    ]);
    const output = JSON.stringify([...info.mock.calls, ...warn.mock.calls]);
    for (const value of ["single-use-code", "apple-refresh", "apple-owner"])
      expect(output).not.toContain(value);
  });
});

describe("account hooks", () => {
  const hooks = () => createAuthOptions(env).databaseHooks!.account!;
  const callback = { path: "/callback/:id" } as never;
  const encrypted = (token: string) =>
    symmetricEncrypt({ key: secret, data: token });

  it("keeps only an Apple callback's refresh token, sealed with the Services ID", async () => {
    const tokens = {
      accessToken: await encrypted("access"),
      refreshToken: await encrypted("android-refresh"),
      idToken: "id",
      accessTokenExpiresAt: new Date(),
      refreshTokenExpiresAt: new Date(),
    };
    const create = hooks().create!.before!;
    const kept = await create(
      { providerId: "apple", accountId: "a", userId: "u", ...tokens } as never,
      callback,
    );
    const data = (kept as { data: Record<string, unknown> }).data;
    expect(await openAppleToken(secret, data.refreshToken as string)).toEqual({
      c: "app.shaxda.play.signin",
      t: "android-refresh",
    });
    expect(data).toMatchObject({
      accessToken: null,
      idToken: null,
      accessTokenExpiresAt: null,
      refreshTokenExpiresAt: null,
    });
    for (const [providerId, ctx] of [
      ["google", callback],
      ["apple", { path: "/sign-in/social" }],
      ["apple", null],
    ] as const) {
      const dropped = await create(
        { providerId, accountId: "a", userId: "u", ...tokens } as never,
        ctx as never,
      );
      expect((dropped as { data: Record<string, unknown> }).data).toMatchObject(
        { refreshToken: null, accessToken: null, idToken: null },
      );
    }
  });

  it("lets an update keep a sealed Apple token and drops any other refresh token", async () => {
    const update = hooks().update!.before!;
    const sealed = await sealAppleToken(secret, "app.shaxda.play", "ios");
    const data = async (account: Record<string, unknown>) =>
      (
        (await update(account as never, null)) as {
          data: Record<string, unknown>;
        }
      ).data;
    expect(await data({ refreshToken: sealed })).toMatchObject({
      refreshToken: sealed,
      accessToken: null,
      idToken: null,
    });
    expect(
      await data({ refreshToken: await encrypted("raw"), accessToken: "x" }),
    ).toMatchObject({ refreshToken: null, accessToken: null });
    // An update that does not touch the refresh token leaves it alone.
    expect(await data({ scope: "email" })).not.toHaveProperty("refreshToken");
  });
});
