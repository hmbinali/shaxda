import { responseFixtures } from "@shaxda/shared/api";
import { webOrigin } from "./origins";
import { setAuthTokenSource } from "./session";
import { requestApi, webRequest } from "./web";

const alias = "/api/v1/players/old_handle";
const canonical =
  "/api/v1/players/" + responseFixtures.profile.profile.username;

function redirect(location: string, status = 302) {
  return new Response(null, { status, headers: { Location: location } });
}

function mockFetch() {
  return jest
    .spyOn(globalThis, "fetch")
    .mockRejectedValue(new Error("Unexpected request"));
}

afterEach(() => {
  setAuthTokenSource(null);
  jest.restoreAllMocks();
});

test.each([
  {
    viewer: "signed in",
    token: "fixture-session",
    location: canonical + "?days=90",
  },
  { viewer: "signed out", token: null, location: webOrigin() + canonical },
])(
  "keeps the original chart window when following a profile alias ($viewer)",
  async ({ token, location }) => {
    setAuthTokenSource({ getToken: async () => token, clear: jest.fn() });
    const wire = mockFetch()
      .mockResolvedValueOnce(redirect(location))
      .mockResolvedValueOnce(
        new Response(JSON.stringify(responseFixtures.profile)),
      );

    await expect(
      requestApi("profile", {
        params: { username: "old_handle" },
        query: { days: 7 },
      }),
    ).resolves.toEqual(responseFixtures.profile);

    expect(wire).toHaveBeenCalledTimes(2);
    const options = expect.objectContaining({
      method: "GET",
      redirect: "manual",
      credentials: "omit",
      headers: token
        ? { Accept: "application/json", Authorization: "Bearer " + token }
        : { Accept: "application/json" },
    });
    expect(wire).toHaveBeenNthCalledWith(
      1,
      webOrigin() + alias + "?days=7",
      options,
    );
    expect(wire).toHaveBeenNthCalledWith(
      2,
      webOrigin() + canonical + "?days=7",
      options,
    );
  },
);

test.each([
  "//elsewhere.invalid" + canonical,
  "/api/v1/me",
  canonical + "/rating",
  "/api/v1/players/invalid%2Fname",
  "http://[",
  "",
])(
  "refuses an invalid profile redirect before forwarding the bearer to %s",
  async (location) => {
    setAuthTokenSource({
      getToken: async () => "fixture-session",
      clear: jest.fn(),
    });
    const wire = mockFetch().mockResolvedValueOnce(redirect(location));
    await expect(
      webRequest(alias, "GET", undefined, false),
    ).rejects.toMatchObject({
      code: "service-unavailable",
    });
    expect(wire).toHaveBeenCalledTimes(1);
    expect(wire).toHaveBeenCalledWith(
      webOrigin() + alias,
      expect.objectContaining({ redirect: "manual" }),
    );
  },
);

test.each([
  { status: 302, location: "//elsewhere.invalid" + canonical },
  { status: 301, location: canonical },
])(
  "signed-out reads also refuse $status to $location",
  async ({ status, location }) => {
    const wire = mockFetch().mockResolvedValueOnce(redirect(location, status));
    await expect(
      webRequest(alias, "GET", undefined, false),
    ).rejects.toMatchObject({
      code: "service-unavailable",
    });
    expect(wire).toHaveBeenCalledTimes(1);
    expect(wire).toHaveBeenCalledWith(
      webOrigin() + alias,
      expect.objectContaining({
        headers: { Accept: "application/json" },
      }),
    );
  },
);

test("handles an expired session on the canonical profile", async () => {
  const clear = jest.fn(async () => {});
  setAuthTokenSource({ getToken: async () => "fixture-session", clear });
  mockFetch()
    .mockResolvedValueOnce(redirect(canonical))
    .mockResolvedValueOnce(new Response(null, { status: 401 }));
  expect((await webRequest(alias, "GET", undefined, false)).status).toBe(401);
  expect(clear).toHaveBeenCalledTimes(1);
});

test.each([302, 307])("refuses a second redirect (%i)", async (status) => {
  const wire = mockFetch()
    .mockResolvedValueOnce(redirect(canonical))
    .mockResolvedValueOnce(redirect(alias, status));
  await expect(
    webRequest(alias, "GET", undefined, false),
  ).rejects.toMatchObject({
    code: "service-unavailable",
  });
  expect(wire).toHaveBeenCalledTimes(2);
});

test.each([
  [alias + "/rating", "GET"],
  ["/api/online/identity", "GET"],
  ["/api/v1/history", "GET"],
  [alias, "POST"],
])("retains redirect error mode for %s with %s", async (path, method) => {
  const wire = mockFetch();
  await expect(webRequest(path, method, undefined, false)).rejects.toThrow(
    "Unexpected request",
  );
  expect(wire).toHaveBeenCalledTimes(1);
  expect(wire).toHaveBeenCalledWith(
    webOrigin() + path,
    expect.objectContaining({ redirect: "error" }),
  );
});
