import { symmetricDecrypt, symmetricEncrypt } from "better-auth/crypto";
import { z } from "zod";

// Sign in with Apple token retention and revocation (auth-flow §2.2–2.3,
// A3 §3.5). Only the refresh token is kept, encrypted together with the
// client id that the user authorized, because Apple's revoke call needs both.
export const appleService = "app.shaxda.play.signin";
export const appleBundle = "app.shaxda.play";
export type AppleClient = typeof appleService | typeof appleBundle;
export type AppleOutcome =
  "stored" | "sub-mismatch" | "exchange-failed" | "revoked" | "revoke-failed";

export type AppleSecrets = {
  BETTER_AUTH_SECRET: string;
  APPLE_CLIENT_SECRET?: string;
  APPLE_NATIVE_CLIENT_SECRET?: string;
};

const sealed = z.strictObject({
  c: z.enum([appleService, appleBundle]),
  t: z.string().min(1).max(4096),
});
const tokenReply = z.object({
  refresh_token: z.string().min(1).max(4096),
  id_token: z.string().min(1).max(8192),
});
const appleTimeoutMs = 10_000;

// The outcome is the whole log record: never a code, token, id or `sub`.
export function logAppleOutcome(outcome: AppleOutcome) {
  const failed = outcome !== "stored" && outcome !== "revoked";
  console[failed ? "warn" : "info"]("appleToken", { outcome });
}

export function appleClientSecret(
  env: Omit<AppleSecrets, "BETTER_AUTH_SECRET">,
  client: AppleClient,
): string | null {
  const value =
    client === appleService
      ? env.APPLE_CLIENT_SECRET
      : env.APPLE_NATIVE_CLIENT_SECRET;
  return value?.trim() || null;
}

export function sealAppleToken(
  secret: string,
  client: AppleClient,
  token: string,
): Promise<string> {
  return symmetricEncrypt({
    key: secret,
    data: JSON.stringify({ c: client, t: token }),
  });
}

export async function openAppleToken(
  secret: string,
  value: string | null | undefined,
): Promise<z.infer<typeof sealed> | null> {
  if (!value) return null;
  try {
    return sealed.parse(
      JSON.parse(await symmetricDecrypt({ key: secret, data: value })),
    );
  } catch {
    return null;
  }
}

function post(url: string, form: Record<string, string>) {
  return fetch(url, {
    method: "POST",
    headers: {
      "content-type": "application/x-www-form-urlencoded",
      accept: "application/json",
    },
    body: new URLSearchParams(form),
    signal: AbortSignal.timeout(appleTimeoutMs),
  }).catch(() => null);
}

// Native iOS codes carry no redirect_uri, so none is sent (Apple: only when
// the authorization request had one).
export async function exchangeAppleCode(
  clientSecret: string,
  code: string,
): Promise<{ refreshToken: string; idToken: string } | null> {
  const response = await post("https://appleid.apple.com/auth/token", {
    client_id: appleBundle,
    client_secret: clientSecret,
    grant_type: "authorization_code",
    code,
  });
  if (!response?.ok) return null;
  const reply = tokenReply.safeParse(await response.json().catch(() => null));
  return reply.success
    ? { refreshToken: reply.data.refresh_token, idToken: reply.data.id_token }
    : null;
}

function jwtPayload(token: string): unknown {
  return JSON.parse(
    new TextDecoder().decode(
      Uint8Array.from(
        atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")),
        (char) => char.charCodeAt(0),
      ),
    ),
  );
}

// Whole days until a client-secret JWT expires, read without verifying it,
// for the renewal warning on /admin/stats. Null when unset or unreadable.
export function appleSecretDaysLeft(
  value: string | undefined,
  now: number,
): number | null {
  try {
    const { exp } = z.object({ exp: z.number() }).parse(jwtPayload(value!));
    return Math.floor((exp * 1000 - now) / 86_400_000);
  } catch {
    return null;
  }
}

// Reads claims of an ID token whose signature the caller already verified.
export function appleTokenClaims(
  token: string,
): { sub: string; aud: string[] } | null {
  try {
    const payload = jwtPayload(token);
    const claims = z
      .object({
        sub: z.string().min(1),
        aud: z.union([z.string(), z.array(z.string())]),
      })
      .parse(payload);
    return {
      sub: claims.sub,
      aud: typeof claims.aud === "string" ? [claims.aud] : claims.aud,
    };
  } catch {
    return null;
  }
}

// Apple answers 200 when it revoked the token or the token was already
// invalid. Every other answer, and a token we cannot read, is a failed
// revoke; deletion goes on either way (TN3194).
export async function revokeAppleToken(
  env: AppleSecrets,
  value: string | null | undefined,
): Promise<AppleOutcome> {
  const token = await openAppleToken(env.BETTER_AUTH_SECRET, value);
  const clientSecret = token && appleClientSecret(env, token.c);
  const response =
    token && clientSecret
      ? await post("https://appleid.apple.com/auth/revoke", {
          client_id: token.c,
          client_secret: clientSecret,
          token: token.t,
          token_type_hint: "refresh_token",
        })
      : null;
  return response?.status === 200 ? "revoked" : "revoke-failed";
}
