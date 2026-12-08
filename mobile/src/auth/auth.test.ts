import { Platform } from "react-native";
import * as Browser from "expo-web-browser";
import * as Apple from "expo-apple-authentication";
import * as Crypto from "expo-crypto";
import * as Store from "expo-secure-store";
import { GoogleSignin } from "@react-native-google-signin/google-signin";
import { responseFixtures } from "@shaxda/shared/api";
import { accountRequest, readAccount, requestIdentityTicket } from "./account";
import {
  initializeAuth,
  restoreSession,
  signOut,
  subscribeSession,
  webOrigin,
} from "./session";
import { signInWithApple, signInWithGoogle } from "./providers";

jest.mock("expo-secure-store", () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));
jest.mock("expo-apple-authentication", () => ({
  signInAsync: jest.fn(),
  AppleAuthenticationScope: { EMAIL: 1 },
}));
jest.mock("expo-web-browser", () => ({
  openAuthSessionAsync: jest.fn(),
  WebBrowserResultType: { CANCEL: "cancel" },
}));
jest.mock("expo-crypto", () => ({
  getRandomBytesAsync: jest.fn(),
  digestStringAsync: jest.fn(),
  CryptoDigestAlgorithm: { SHA256: "SHA-256" },
  CryptoEncoding: { BASE64: "base64" },
}));
jest.mock("@react-native-google-signin/google-signin", () => ({
  GoogleSignin: {
    configure: jest.fn(),
    hasPlayServices: jest.fn(),
    signIn: jest.fn(),
  },
  isSuccessResponse: (r: { type: string }) => r.type === "success",
  isErrorWithCode: () => false,
  statusCodes: {},
}));
const request = jest.fn<ReturnType<typeof fetch>, Parameters<typeof fetch>>();
const initialFetch = global.fetch;
const os = Platform.OS;
let stored: string | null;
const response = (json: unknown, status = 200, token?: string) =>
  new Response(JSON.stringify(json), {
    status,
    headers: token ? { "set-auth-token": token } : {},
  });
const social = () =>
  response(
    { token: "raw", redirect: false, user: { id: "fixture" } },
    200,
    "signed",
  );
const attempt = () => {
  const [url, init] = request.mock.calls.at(-1)!;
  return { url, headers: init?.headers, body: JSON.parse(String(init?.body)) };
};
beforeEach(() => {
  jest.clearAllMocks();
  request.mockReset();
  global.fetch = request as typeof fetch;
  stored = null;
  jest.mocked(Store.getItemAsync).mockImplementation(async () => stored);
  jest.mocked(Store.deleteItemAsync).mockImplementation(async () => {
    stored = null;
  });
  jest.mocked(Store.setItemAsync).mockImplementation(async (_key, token) => {
    stored = token;
  });
  jest.mocked(Crypto.getRandomBytesAsync).mockResolvedValue(new Uint8Array(32));
});
afterEach(() => {
  Platform.OS = os;
  global.fetch = initialFetch;
});

it.each(["ios", "android"] as const)(
  "signs in with native Google on %s",
  async (platform) => {
    Platform.OS = platform;
    jest.mocked(GoogleSignin.signIn).mockResolvedValue({
      type: "success",
      data: { idToken: "provider" },
    } as Awaited<ReturnType<typeof GoogleSignin.signIn>>);
    request.mockResolvedValue(social());
    expect(await signInWithGoogle()).toBe(true);
    expect(GoogleSignin.configure).toHaveBeenCalledWith({
      webClientId: expect.stringContaining("4kn2us4"),
      iosClientId: expect.stringContaining("gmultrf"),
    });
    expect(attempt()).toMatchObject({
      url: webOrigin + "/api/auth/sign-in/social",
      body: { provider: "google", idToken: { token: "provider" } },
    });
    expect(stored).toBe("signed");
  },
);
it("takes the local fixture through the normal social exchange and bearer storage", async () => {
  const origin = "http://localhost:5174";
  const env = jest.replaceProperty(process, "env", {
    ...process.env,
    EXPO_PUBLIC_WEB_ORIGIN: origin,
    EXPO_PUBLIC_MAESTRO_ACCOUNT: "1",
  });
  try {
    await jest.isolateModulesAsync(async () => {
      const store = jest.requireMock<typeof Store>("expo-secure-store");
      const providers =
        jest.requireActual<typeof import("./providers")>("./providers");
      request
        .mockResolvedValueOnce(response({ token: "fixture-id-token" }))
        .mockResolvedValueOnce(social());
      expect(await providers.signInWithGoogle()).toBe(true);
      expect(request.mock.calls[0]).toEqual([
        origin + "/__maestro/google",
        {
          method: "POST",
          credentials: "omit",
          redirect: "error",
        },
      ]);
      expect(attempt()).toMatchObject({
        url: origin + "/api/auth/sign-in/social",
        body: { provider: "google", idToken: { token: "fixture-id-token" } },
      });
      expect(store.setItemAsync).toHaveBeenCalledWith(
        "shaxda.session.v1.localhost-5174",
        "signed",
        expect.anything(),
      );
    });
  } finally {
    env.restore();
  }
});
it("sends the nonce digest to Apple and the raw nonce to Better Auth", async () => {
  Platform.OS = "ios";
  const raw = "AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8";
  jest
    .mocked(Crypto.getRandomBytesAsync)
    .mockResolvedValue(Uint8Array.from({ length: 32 }, (_, i) => i));
  jest.mocked(Crypto.digestStringAsync).mockResolvedValue("fixture-digest");
  jest.mocked(Apple.signInAsync).mockResolvedValue({
    identityToken: "provider",
  } as Apple.AppleAuthenticationCredential);
  request.mockResolvedValue(social());
  await signInWithApple();
  expect(Crypto.digestStringAsync).toHaveBeenCalledWith(
    Crypto.CryptoDigestAlgorithm.SHA256,
    raw,
  );
  expect(Apple.signInAsync).toHaveBeenCalledWith({
    nonce: "fixture-digest",
    requestedScopes: [1],
  });
  expect(attempt().body).toEqual({
    provider: "apple",
    idToken: { token: "provider", nonce: raw },
  });
});
it("hands Apple's authorization code to the grant route after an iOS sign-in and ignores its failure", async () => {
  Platform.OS = "ios";
  jest.mocked(Crypto.digestStringAsync).mockResolvedValue("fixture-digest");
  jest.mocked(Apple.signInAsync).mockResolvedValue({
    identityToken: "provider",
    authorizationCode: "single-use-code",
  } as Apple.AppleAuthenticationCredential);
  const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
  for (const grant of [
    () => Promise.resolve(new Response(null, { status: 204 })),
    () => Promise.resolve(response({ error: "grant_failed" }, 502)),
    () => Promise.reject(new TypeError("network")),
  ]) {
    request.mockReset();
    request.mockResolvedValueOnce(social()).mockImplementationOnce(grant);
    expect(await signInWithApple()).toBe(true);
    await settle();
    const [url, init] = request.mock.calls[1];
    expect(url).toBe(webOrigin + "/auth/native/apple/grant");
    expect(init).toMatchObject({
      method: "POST",
      credentials: "omit",
      headers: { Authorization: "Bearer signed" },
    });
    expect(JSON.parse(String(init?.body))).toEqual({
      authorizationCode: "single-use-code",
    });
    expect(stored).toBe("signed");
  }
  // No code (or a failed sign-in) sends no grant.
  request.mockReset();
  jest.mocked(Apple.signInAsync).mockResolvedValue({
    identityToken: "provider",
    authorizationCode: null,
  } as Apple.AppleAuthenticationCredential);
  request.mockResolvedValueOnce(social());
  expect(await signInWithApple()).toBe(true);
  await settle();
  expect(request).toHaveBeenCalledTimes(1);
});
it("keeps the verifier in memory and exchanges only the auth-session result", async () => {
  Platform.OS = "android";
  stored = "original";
  const code = "C".repeat(43);
  jest
    .mocked(Crypto.digestStringAsync)
    .mockResolvedValue("x".repeat(42) + "+=");
  jest
    .mocked(Browser.openAuthSessionAsync)
    .mockResolvedValue({ type: "success", url: "shaxda://auth?code=" + code });
  request.mockResolvedValue(response({ token: "new" }));
  await signInWithApple(true);
  expect(Crypto.digestStringAsync).toHaveBeenCalledWith(
    Crypto.CryptoDigestAlgorithm.SHA256,
    "A".repeat(43),
    { encoding: Crypto.CryptoEncoding.BASE64 },
  );
  expect(Browser.openAuthSessionAsync).toHaveBeenCalledWith(
    webOrigin + "/auth/native/apple?challenge=" + "x".repeat(42) + "-",
    "shaxda://auth",
  );
  expect(attempt()).toMatchObject({
    url: webOrigin + "/auth/native/exchange",
    body: { code, verifier: "A".repeat(43) },
    headers: { Authorization: "Bearer original" },
  });
  expect(stored).toBe("new");
});
it.each([
  "shaxda://auth/other?code=" + "C".repeat(43),
  "shaxda://auth?error=failed",
  "shaxda://auth?code=" + "C".repeat(43) + "&token=bad",
])("rejects unexpected browser results", async (url) => {
  Platform.OS = "android";
  jest.mocked(Crypto.digestStringAsync).mockResolvedValue("digest");
  jest
    .mocked(Browser.openAuthSessionAsync)
    .mockResolvedValue({ type: "success", url });
  await expect(signInWithApple()).rejects.toThrow("sign-in");
  expect(request).not.toHaveBeenCalled();
  expect(stored).toBeNull();
});
it("leaves a cancelled browser session signed out", async () => {
  Platform.OS = "android";
  jest.mocked(Crypto.digestStringAsync).mockResolvedValue("digest");
  jest
    .mocked(Browser.openAuthSessionAsync)
    .mockResolvedValue({ type: Browser.WebBrowserResultType.CANCEL });
  expect(await signInWithApple()).toBe(false);
  expect(request).not.toHaveBeenCalled();
});
it("restores a stored session before reading the owner and normalizes registration", async () => {
  stored = "signed";
  request
    .mockResolvedValueOnce(
      response({ session: { id: "s" }, user: { id: "owner" } }),
    )
    .mockResolvedValueOnce(response(responseFixtures.me))
    .mockResolvedValueOnce(response({ username: "fixture" }));
  expect(await readAccount()).toEqual(responseFixtures.me);
  expect(request.mock.calls.map((c) => c[0])).toEqual([
    webOrigin + "/api/auth/get-session",
    webOrigin + "/api/v1/me",
  ]);
  await accountRequest("register", {
    username: "  Fixture ",
    avatarMode: "initial",
  });
  expect(attempt().body).toEqual({
    username: "fixture",
    avatarMode: "initial",
  });
});
it("sends only the ticket scope and returns only a validated room credential", async () => {
  stored = "session-secret";
  request.mockResolvedValue(
    response({ ticket: "token.signature", expiresAt: 1234 }),
  );
  const ticket = await requestIdentityTicket({
    action: "join",
    roomCode: "ABCDEFGH",
  });
  expect(ticket).toEqual({ ticket: "token.signature", expiresAt: 1234 });
  expect(attempt()).toEqual({
    url: webOrigin + "/api/online/identity",
    headers: {
      Authorization: "Bearer session-secret",
      "Content-Type": "application/json",
    },
    body: { action: "join", roomCode: "ABCDEFGH" },
  });
});
it("clears an expired token and starts no requests for guests", async () => {
  stored = "old";
  request.mockResolvedValue(response(null, 401));
  expect(await restoreSession()).toBe(false);
  expect(await readAccount()).toEqual({ status: "signedOut" });
  expect(request).toHaveBeenCalledTimes(1);
});
it("keeps a valid session on network failure and clears it on failed sign-out", async () => {
  stored = "old";
  request.mockRejectedValue(new Error("offline"));
  await expect(restoreSession()).rejects.toThrow();
  expect(stored).toBe("old");
  await signOut();
  expect(stored).toBeNull();
});

it("keeps a newer credential when an earlier owner request returns 401", async () => {
  stored = "old";
  let release!: (value: Response) => void;
  let started!: () => void;
  const inFlight = new Promise<void>((resolve) => {
    started = resolve;
  });
  request.mockImplementationOnce(() => {
    started();
    return new Promise((resolve) => {
      release = resolve;
    });
  });
  const earlier = accountRequest("me");
  await inFlight;
  Platform.OS = "ios";
  jest.mocked(GoogleSignin.signIn).mockResolvedValue({
    type: "success",
    data: { idToken: "provider" },
  } as Awaited<ReturnType<typeof GoogleSignin.signIn>>);
  request.mockResolvedValueOnce(social());
  await signInWithGoogle();
  release(response(null, 401));
  await expect(earlier).rejects.toThrow("signed-out");
  expect(stored).toBe("signed");
});

it("keeps the original owner after the server refuses a different reauthentication account", async () => {
  stored = "original";
  Platform.OS = "ios";
  jest.mocked(GoogleSignin.signIn).mockResolvedValue({
    type: "success",
    data: { idToken: "provider" },
  } as Awaited<ReturnType<typeof GoogleSignin.signIn>>);
  request.mockResolvedValueOnce(response({ code: "differentAccount" }, 403));
  await expect(signInWithGoogle(true)).rejects.toThrow("differentAccount");
  expect(attempt().headers).toMatchObject({ Authorization: "Bearer original" });
  expect(stored).toBe("original");
});

it.each(["google", "apple-ios", "apple-android"])(
  "keeps the deletion cookie in the native jar across %s reauthentication",
  async (provider) => {
    stored = "original";
    Platform.OS = provider === "apple-android" ? "android" : "ios";
    jest.mocked(GoogleSignin.signIn).mockResolvedValue({
      type: "success",
      data: { idToken: "fixture" },
    } as Awaited<ReturnType<typeof GoogleSignin.signIn>>);
    jest.mocked(Apple.signInAsync).mockResolvedValue({
      identityToken: "fixture",
    } as Apple.AppleAuthenticationCredential);
    jest.mocked(Crypto.digestStringAsync).mockResolvedValue("A".repeat(43));
    jest.mocked(Browser.openAuthSessionAsync).mockResolvedValue({
      type: "success",
      url: "shaxda://auth?code=" + "C".repeat(43),
    });
    const deletion = webOrigin + "/api/v1/me/deletion";
    const status = {
      ...responseFixtures.deletionStatus,
      dueAt: null,
      recent: false,
    };
    request
      .mockResolvedValueOnce(
        new Response(JSON.stringify(status), {
          headers: {
            "set-cookie":
              "shaxda-mobile-delete-reauth=opaque; HttpOnly; Path=/api/v1/me/deletion; SameSite=Strict",
          },
        }),
      )
      .mockResolvedValueOnce(
        provider === "apple-android" ? response({ token: "signed" }) : social(),
      )
      .mockResolvedValueOnce(response({ ...status, recent: true }))
      .mockResolvedValueOnce(response(responseFixtures.requestDeletion));
    expect((await accountRequest("deletionStatus")).recent).toBe(false);
    expect(
      await (provider === "google"
        ? signInWithGoogle(true)
        : signInWithApple(true)),
    ).toBe(true);
    expect((await accountRequest("deletionStatus")).recent).toBe(true);
    await accountRequest("requestDeletion", {
      confirm: "fixture",
      acknowledge: "on",
    });
    // React Native owns the HttpOnly cookie. Only the original and returning
    // deletion requests opt into its native jar; JS never copies the cookie.
    expect(
      request.mock.calls.map(([url, init]) => [
        url,
        init?.credentials,
        new Headers(init?.headers).get("authorization"),
      ]),
    ).toEqual([
      [deletion, "include", "Bearer original"],
      [
        webOrigin +
          (provider === "apple-android"
            ? "/auth/native/exchange"
            : "/api/auth/sign-in/social"),
        "omit",
        "Bearer original",
      ],
      [deletion, "include", "Bearer signed"],
      [deletion, "include", "Bearer signed"],
    ]);
    expect(Store.setItemAsync).toHaveBeenCalledTimes(1);
    expect(Store.setItemAsync).toHaveBeenCalledWith(
      expect.any(String),
      "signed",
      expect.any(Object),
    );
  },
);

it("registers the SecureStore token source at startup and publishes signed-out state on a network 401", async () => {
  stored = "restored";
  const register = jest.fn<
    ReturnType<Parameters<typeof initializeAuth>[0]>,
    Parameters<Parameters<typeof initializeAuth>[0]>
  >();
  initializeAuth(register);
  const [source] = register.mock.calls[0]!;
  expect(await source.getToken()).toBe("restored");
  const notify = jest.fn();
  const unsubscribe = subscribeSession(notify);
  try {
    await source.clear();
    expect(Store.deleteItemAsync).toHaveBeenCalledTimes(1);
    expect(notify).toHaveBeenCalledTimes(1);
    expect(await source.getToken()).toBeNull();
    expect(await readAccount()).toEqual({ status: "signedOut" });
    expect(request).not.toHaveBeenCalled();
  } finally {
    unsubscribe();
  }
});
