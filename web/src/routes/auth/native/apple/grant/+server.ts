import { z } from "zod";
import { getAuth } from "$lib/server/auth";
import {
  appleBundle,
  appleClientSecret,
  appleTokenClaims,
  exchangeAppleCode,
  logAppleOutcome,
  sealAppleToken,
} from "$lib/server/auth/apple";
import { nativeHeaders } from "$lib/server/auth/native";
import { canonicalAuthOrigin } from "$lib/server/auth/options";
import type { RequestHandler } from "./$types";

// auth-flow §2.2: the iOS app hands over the native sheet's single-use
// authorization code right after an Apple sign-in, so that A3 finalization
// can revoke the resulting refresh token.
const grant = z.strictObject({
  authorizationCode: z.string().min(1).max(512),
});
const failed = (status: number) =>
  Response.json({ error: "grant_failed" }, { status, headers: nativeHeaders });

export const prerender = false;
export const POST: RequestHandler = async ({ request, platform, locals }) => {
  const env = platform?.env;
  if (!env) return new Response(null, { status: 503, headers: nativeHeaders });
  const origin = request.headers.get("origin");
  if (origin !== null && origin !== canonicalAuthOrigin(env.AUTH_BASE_URL))
    return failed(403);
  // Bearer only: the hook resolves just the bearer when one is present.
  if (!request.headers.has("authorization") || !locals.user) return failed(401);
  if (
    request.headers.get("content-type")?.split(";")[0].trim() !==
    "application/json"
  )
    return failed(400);
  const body = grant.safeParse(await request.json().catch(() => null));
  if (!body.success) return failed(400);

  const context = await getAuth(env).$context;
  const owner = (
    await context.internalAdapter.findAccounts(locals.user.id)
  ).find((account) => account.providerId === "apple");
  if (!owner) {
    logAppleOutcome("sub-mismatch");
    return failed(403);
  }
  const secret = appleClientSecret(env, appleBundle);
  const provider = context.socialProviders.find(({ id }) => id === "apple");
  const tokens =
    secret && provider
      ? await exchangeAppleCode(secret, body.data.authorizationCode)
      : null;
  // Better Auth's Apple verifier checks the signature, issuer and age; the
  // audience must then be the app itself, not the web Services ID.
  const claims =
    tokens && (await provider?.verifyIdToken?.(tokens.idToken))
      ? appleTokenClaims(tokens.idToken)
      : null;
  if (!tokens || !claims || !claims.aud.includes(appleBundle)) {
    logAppleOutcome("exchange-failed");
    return failed(502);
  }
  if (claims.sub !== owner.accountId) {
    logAppleOutcome("sub-mismatch");
    return failed(403);
  }
  await context.internalAdapter.updateAccount(owner.id, {
    refreshToken: await sealAppleToken(
      env.BETTER_AUTH_SECRET,
      appleBundle,
      tokens.refreshToken,
    ),
  });
  logAppleOutcome("stored");
  return new Response(null, { status: 204, headers: nativeHeaders });
};
