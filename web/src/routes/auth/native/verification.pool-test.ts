/// <reference types="../../../../../packages/db/node_modules/@cloudflare/vitest-pool-workers/types/cloudflare-test" />
import { applyD1Migrations, env, type D1Migration } from "cloudflare:test";
import { symmetricEncrypt } from "better-auth/crypto";
import { expect, it, vi } from "vitest";
import { getAuth } from "$lib/server/auth";
import { base64url } from "$lib/server/auth/native";
import { POST } from "./exchange/+server";

vi.mock("$app/server", () => ({ getRequestEvent: () => undefined }));

it("atomically redeems a verification row on the migrated D1 database", async () => {
  const bindings = env as unknown as {
    DB: App.Platform["env"]["DB"];
    TEST_MIGRATIONS: D1Migration[];
  };
  await applyD1Migrations(bindings.DB, bindings.TEST_MIGRATIONS);
  const platform = {
    env: {
      DB: bindings.DB,
      AUTH_BASE_URL: "https://shaxda.test",
      BETTER_AUTH_SECRET: "local-pool-fixture-signing-key-32-bytes",
      GOOGLE_CLIENT_ID: "web",
      GOOGLE_CLIENT_SECRET: "fixture",
    },
  };
  const code = base64url(crypto.getRandomValues(new Uint8Array(32)));
  const verifier = base64url(crypto.getRandomValues(new Uint8Array(32)));
  const challenge = base64url(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)),
    ),
  );
  const identifier = "native-auth:" + code;
  const { internalAdapter } = await getAuth(platform.env).$context;
  await internalAdapter.createVerificationValue({
    identifier,
    expiresAt: new Date(Date.now() + 60_000),
    value: await symmetricEncrypt({
      key: platform.env.BETTER_AUTH_SECRET,
      data: JSON.stringify({
        token: "fixture-token",
        userId: "fixture",
        challenge,
      }),
    }),
  });
  async function redeem() {
    return POST({
      platform,
      locals: { user: null },
      request: new Request("https://shaxda.test/auth/native/exchange", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ code, verifier }),
      }),
    } as Parameters<typeof POST>[0]);
  }
  const results = await Promise.all([redeem(), redeem()]);
  expect(results.map((r) => r.status).sort()).toEqual([200, 400]);
  expect(await results.find((r) => r.ok)!.json()).toEqual({
    token: "fixture-token",
  });
  expect(
    await bindings.DB.prepare(
      "SELECT id FROM verification WHERE identifier = ?",
    )
      .bind(identifier)
      .first(),
  ).toBeNull();
});
