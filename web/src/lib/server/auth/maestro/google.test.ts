// @vitest-environment node
import { afterEach, expect, it, vi } from "vitest";
import { testStore } from "../../../../routes/api/v1/_test-store";
import { GET as me } from "../../../../routes/api/v1/me/+server";
import { POST as register } from "../../../../routes/api/v1/me/registration/+server";
import { POST as requestDeletion } from "../../../../routes/api/v1/me/deletion/+server";
import { POST as cancel } from "../../../../routes/api/v1/me/deletion/cancel/+server";
import { getAuth } from "../index";
import { resolveAccountSession } from "../deletion";
import { createGoogleFixture } from "./google";

afterEach(() => vi.unstubAllGlobals());

it("registers, revokes the first session and restores the pending owner on a second fixture sign-in", async () => {
  const issuer = createGoogleFixture();
  const store = testStore();
  store.env.GOOGLE_CLIENT_ID = "shaxda-e2e-google-client";
  vi.stubGlobal("fetch", async (input: RequestInfo | URL) => {
    const url = input instanceof Request ? input.url : String(input);
    expect(url).toBe("https://www.googleapis.com/oauth2/v3/certs");
    return Response.json(issuer.jwks);
  });
  async function signIn() {
    const result = await getAuth(store.env).handler(
      new Request(store.env.AUTH_BASE_URL + "/api/auth/sign-in/social", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          provider: "google",
          idToken: { token: issuer.idToken() },
        }),
      }),
    );
    expect(result.status).toBe(200);
    const bearer = result.headers.get("set-auth-token");
    expect(bearer).toBeTruthy();
    return {
      bearer: new Headers({ authorization: "Bearer " + bearer }),
      cookie: result.headers.getSetCookie()[0].split(";")[0],
    };
  }
  try {
    const first = await signIn();
    const readMe = async (cookie: string) =>
      (await store.call(me, "/api/v1/me", { cookie })).json();
    expect(await readMe(first.cookie)).toMatchObject({ status: "incomplete" });
    const username = "loox_7";
    const registration = await store.call(register, "/api/v1/me/registration", {
      cookie: first.cookie,
      body: { username, avatarMode: "initial" },
    });
    expect(await registration.json()).toEqual({ username });
    const sevenDays = 7 * 24 * 60 * 60 * 1000;
    const earliestDue = Date.now() + sevenDays;
    const deletion = await store.call(requestDeletion, "/api/v1/me/deletion", {
      cookie: first.cookie,
      body: { confirm: username, acknowledge: "on" },
    });
    expect(deletion.status).toBe(200);
    const { dueAt } = await deletion.json();
    expect(dueAt).toBeGreaterThanOrEqual(earliestDue);
    expect(dueAt).toBeLessThanOrEqual(Date.now() + sevenDays);
    expect(await resolveAccountSession(store.env, first.bearer)).toBeNull();
    const again = await signIn();
    expect((await resolveAccountSession(store.env, again.bearer))?.dueAt).toBe(
      dueAt,
    );
    expect(await readMe(again.cookie)).toEqual({
      status: "pendingDeletion",
      dueAt,
    });
    const cancelled = await store.call(cancel, "/api/v1/me/deletion/cancel", {
      cookie: again.cookie,
      body: {},
    });
    expect(await cancelled.json()).toEqual({ cancelled: true });
    expect(await readMe(again.cookie)).toMatchObject({
      status: "complete",
      settings: { username },
    });
  } finally {
    store.sql.close();
  }
});
