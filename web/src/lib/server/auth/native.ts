import { createAuthMiddleware } from "better-auth/api";
import { constantTimeEqual, makeSignature } from "better-auth/crypto";
import { z } from "zod";

export const pkce = z
  .string()
  .length(43)
  .regex(/^[A-Za-z0-9_-]+$/);
export const nativeFailure = "shaxda://auth?error=failed";
export const nativeHeaders = {
  "cache-control": "no-store",
  "referrer-policy": "no-referrer",
};
export const nativeSession = z.strictObject({
  token: z.string().min(1),
  userId: z.string().min(1),
  challenge: pkce,
});
export function nativeRedirect(location: string) {
  return new Response(null, {
    status: 302,
    headers: { ...nativeHeaders, location },
  });
}
export function base64url(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
}
export function proofCookie(secure: boolean) {
  return secure ? "__Host-shaxda-apple-return" : "shaxda-apple-return";
}
function signReturn(token: string, challenge: string, secret: string) {
  return makeSignature(`shaxda:native-return:${token}:${challenge}`, secret);
}

// Only a successful Apple callback can authorize transferring its particular
// browser session. An ordinary web session visiting /return has no proof.
export const bindAppleReturn = createAuthMiddleware(async (ctx) => {
  if (ctx.path !== "/callback/:id" || ctx.params?.id !== "apple") return;
  const minted = ctx.context.newSession;
  const location = ctx.context.responseHeaders?.get("location");
  if (!minted || !location) return;
  const origin = new URL(ctx.context.baseURL).origin;
  const url = new URL(location, origin);
  const challenge = pkce.safeParse(url.searchParams.get("challenge"));
  if (
    url.origin !== origin ||
    url.pathname !== "/auth/native/return" ||
    !challenge.success
  )
    return;
  const secure = url.protocol === "https:";
  ctx.setCookie(
    proofCookie(secure),
    await signReturn(minted.session.token, challenge.data, ctx.context.secret),
    {
      secure,
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      maxAge: 60,
    },
  );
});

export async function validReturn(
  proof: string | undefined,
  token: string,
  challenge: string,
  secret: string,
) {
  return (
    !!proof &&
    constantTimeEqual(proof, await signReturn(token, challenge, secret))
  );
}
