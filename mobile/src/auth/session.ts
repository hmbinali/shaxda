import * as SecureStore from "expo-secure-store";
import { z } from "zod";

// Use a separate Keychain/Keystore entry per backend, including preview dev clients.
export const webOrigin =
  process.env.EXPO_PUBLIC_WEB_ORIGIN ??
  (__DEV__ ? "http://localhost:5173" : "https://shaxda.app");
const backend = new URL(webOrigin);
// A separate dev origin also isolates the Maestro credential in SecureStore.
export const maestroAccount =
  __DEV__ &&
  webOrigin === "http://localhost:5174" &&
  process.env.EXPO_PUBLIC_MAESTRO_ACCOUNT === "1";
if (
  backend.origin !== webOrigin ||
  (backend.protocol !== "https:" &&
    !maestroAccount &&
    !(__DEV__ && webOrigin === "http://localhost:5173"))
) {
  throw new Error("Invalid web origin");
}
const key = "shaxda.session.v1." + backend.host.replace(/:/g, "-");
export class AccountError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

// Serialize credential changes. A delayed 401 or provider result must never
// remove or overwrite a session installed after that request started.
let writes: Promise<unknown> = Promise.resolve();
let generation = 0;
const listeners = new Set<() => void>();
export function subscribeSession(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
async function credential() {
  await writes;
  return SecureStore.getItemAsync(key);
}
function update(change: () => Promise<boolean>) {
  const result = writes.then(async () => {
    if (!(await change())) return false;
    generation++;
    for (const notify of listeners) notify();
    return true;
  });
  writes = result.catch(() => {});
  return result;
}
async function forget(token: string) {
  return update(async () => {
    if ((await SecureStore.getItemAsync(key)) !== token) return false;
    await SecureStore.deleteItemAsync(key);
    return true;
  });
}

// The root layout supplies setAuthTokenSource from @/net/session at startup.
// The network layer can restore credentials before any account screen mounts.
export function initializeAuth(
  setAuthTokenSource: (source: {
    getToken(): Promise<string | null>;
    clear(): Promise<void>;
  }) => void,
) {
  setAuthTokenSource({
    getToken: credential,
    async clear() {
      const version = generation;
      await update(async () => {
        if (generation !== version) return false;
        await SecureStore.deleteItemAsync(key);
        return true;
      });
    },
  });
}

type Path =
  | "/api/auth/sign-in/social"
  | "/api/auth/get-session"
  | "/api/auth/sign-out"
  | "/auth/native/exchange"
  | "/auth/native/apple/grant"
  | "/api/online/identity"
  | `/api/v1/${string}`;
async function send(
  path: Path,
  method: string,
  body: unknown,
  token: string | null,
) {
  return fetch(webOrigin + path, {
    method,
    // Keep L5's path-scoped HttpOnly reauth cookie in the platform cookie
    // jar across a provider hop. The browser and provider calls use their
    // own transports. Only the deletion status and submit use this jar.
    credentials: path === "/api/v1/me/deletion" ? "include" : "omit",
    redirect: "error",
    headers: {
      ...(token ? { Authorization: "Bearer " + token } : {}),
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

const errorBody = z.object({
  error: z.union([z.string(), z.object({ code: z.string() })]).optional(),
  code: z.string().optional(),
});
async function failure(response: Response) {
  const result = errorBody.safeParse(await response.json().catch(() => null));
  const error = result.data?.error;
  return new AccountError(
    (typeof error === "object" ? error.code : error) ??
      result.data?.code ??
      "unavailable",
  );
}
export async function ownerRequest(path: Path, method: string, body?: unknown) {
  const token = await credential();
  if (!token) throw new AccountError("signed-out");
  const response = await send(path, method, body, token);
  if (response.status === 401) {
    await forget(token);
    throw new AccountError("signed-out");
  }
  if (!response.ok) throw await failure(response);
  if ((await credential()) !== token) throw new AccountError("session-changed");
  return response;
}

const sessionResponse = z
  .object({
    session: z.object({ id: z.string().min(1) }),
    user: z.object({ id: z.string().min(1) }),
  })
  .nullable();
export async function restoreSession() {
  const token = await credential();
  if (!token) return false;
  const response = await send("/api/auth/get-session", "GET", undefined, token);
  if (
    response.status === 401 ||
    (response.ok && sessionResponse.parse(await response.json()) === null)
  ) {
    await forget(token);
    return false;
  }
  if (!response.ok) throw await failure(response);
  return (await credential()) === token;
}

const jwt = z.string().min(1);
const socialBody = z.discriminatedUnion("provider", [
  z.strictObject({
    provider: z.literal("google"),
    idToken: z.strictObject({ token: jwt }),
  }),
  z.strictObject({
    provider: z.literal("apple"),
    idToken: z.strictObject({ token: jwt, nonce: z.string().min(1) }),
  }),
]);
export const pkceSchema = z
  .string()
  .length(43)
  .regex(/^[A-Za-z0-9_-]+$/);
const exchangeBody = z.strictObject({ code: pkceSchema, verifier: pkceSchema });
type SignIn =
  | { path: "/api/auth/sign-in/social"; body: z.infer<typeof socialBody> }
  | { path: "/auth/native/exchange"; body: z.infer<typeof exchangeBody> };
const socialResult = z.object({
  redirect: z.literal(false),
  token: jwt,
  user: z.object({ id: z.string().min(1) }),
});
const tokenResult = z.object({ token: jwt });
export async function authenticate(
  provider: () => Promise<SignIn | null>,
  reauthenticate = false,
) {
  const version = generation;
  const original = reauthenticate ? await credential() : null;
  if (reauthenticate && !original) throw new AccountError("signed-out");
  const request = await provider();
  if (!request || generation !== version) return false;
  const social = request.path === "/api/auth/sign-in/social";
  const body = (social ? socialBody : exchangeBody).parse(request.body);
  const response = await send(request.path, "POST", body, original);
  if (!response.ok) {
    if (response.status === 401 && original) await forget(original);
    throw await failure(response);
  }
  const json: unknown = await response.json();
  let token: string;
  if (social) {
    socialResult.parse(json);
    token = jwt.parse(response.headers.get("set-auth-token"));
  } else token = tokenResult.parse(json).token;
  return update(async () => {
    if (generation !== version) return false;
    await SecureStore.setItemAsync(key, token, {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
    return true;
  });
}

// auth-flow §2.2: hand Apple's single-use authorization code to the server
// right after an iOS Apple sign-in, so that account deletion can revoke the
// token. Fire-and-forget: a failure is silent, never retried, and leaves the
// user signed in.
const appleGrant = z.strictObject({
  authorizationCode: z.string().min(1).max(512),
});
export function sendAppleGrant(authorizationCode: string | null | undefined) {
  const body = appleGrant.safeParse({ authorizationCode });
  if (!body.success) return;
  void credential()
    .then(
      (token) =>
        token && send("/auth/native/apple/grant", "POST", body.data, token),
    )
    .catch(() => undefined);
}

export async function signOut() {
  const token = await credential();
  // Invalidate in-flight sign-ins even if there is no stored credential.
  await update(async () => {
    if ((await SecureStore.getItemAsync(key)) !== token) return false;
    await SecureStore.deleteItemAsync(key);
    return true;
  });
  if (token) {
    try {
      const response = await send("/api/auth/sign-out", "POST", {}, token);
      if (response.ok)
        z.object({ success: z.literal(true) }).parse(await response.json());
    } catch {
      /* Device sign-out is complete even when offline. */
    }
  }
}
