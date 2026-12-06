import { constantTimeEqual, symmetricDecrypt } from "better-auth/crypto";
import { z } from "zod";
import { getAuth } from "$lib/server/auth";
import { canonicalAuthOrigin } from "$lib/server/auth/options";
import {
  base64url,
  nativeHeaders,
  nativeSession,
  pkce,
} from "$lib/server/auth/native";
import type { RequestHandler } from "./$types";

const exchange = z.strictObject({ code: pkce, verifier: pkce });
const reply = nativeSession.pick({ token: true });
const errorBody = z.strictObject({
  error: z.enum(["differentAccount", "invalid_code"]),
});
const invalid = () =>
  Response.json(errorBody.parse({ error: "invalid_code" }), {
    status: 400,
    headers: nativeHeaders,
  });
export const prerender = false;
export const POST: RequestHandler = async ({ request, platform, locals }) => {
  const env = platform?.env;
  if (!env) return new Response(null, { status: 503, headers: nativeHeaders });
  const origin = request.headers.get("origin");
  if (origin !== null && origin !== canonicalAuthOrigin(env.AUTH_BASE_URL))
    return new Response(null, { status: 403, headers: nativeHeaders });
  if (
    request.headers.get("content-type")?.split(";")[0].trim() !==
    "application/json"
  )
    return invalid();
  const body: unknown = await request.json().catch(() => null);
  const key = z.object({ code: pkce }).safeParse(body);
  if (!key.success) return invalid();
  const { internalAdapter } = await getAuth(env).$context;
  // Drizzle consumes with DELETE ... RETURNING. Even malformed verifiers and
  // concurrent retries can never redeem an already claimed verification row.
  const record = await internalAdapter.consumeVerificationValue(
    "native-auth:" + key.data.code,
  );
  const data = exchange.safeParse(body);
  if (!record || record.expiresAt.getTime() <= Date.now() || !data.success)
    return invalid();
  const saved = nativeSession.parse(
    JSON.parse(
      await symmetricDecrypt({
        key: env.BETTER_AUTH_SECRET,
        data: record.value,
      }),
    ),
  );
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(data.data.verifier),
  );
  if (!constantTimeEqual(saved.challenge, base64url(new Uint8Array(digest))))
    return invalid();
  if (request.headers.has("authorization") && locals.user?.id !== saved.userId)
    return Response.json(errorBody.parse({ error: "differentAccount" }), {
      status: locals.user ? 403 : 401,
      headers: nativeHeaders,
    });
  return Response.json(reply.parse({ token: saved.token }), {
    headers: nativeHeaders,
  });
};
