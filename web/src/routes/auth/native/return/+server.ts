import { symmetricEncrypt } from "better-auth/crypto";
import { getAuth } from "$lib/server/auth";
import {
  base64url,
  nativeFailure,
  nativeRedirect,
  nativeSession,
  pkce,
  proofCookie,
  validReturn,
} from "$lib/server/auth/native";
import type { RequestHandler } from "./$types";

export const prerender = false;
export const GET: RequestHandler = async ({
  url,
  cookies,
  locals,
  platform,
  request,
}) => {
  const challenge = pkce.safeParse(url.searchParams.get("challenge"));
  const env = platform?.env;
  if (
    !env ||
    !locals.session ||
    !challenge.success ||
    url.searchParams.size !== 1 ||
    request.headers.has("authorization")
  )
    return nativeRedirect(nativeFailure);
  const cookie = proofCookie(env.AUTH_BASE_URL.startsWith("https://"));
  if (
    !(await validReturn(
      cookies.get(cookie),
      locals.session.token,
      challenge.data,
      env.BETTER_AUTH_SECRET.trim(),
    ))
  )
    return nativeRedirect(nativeFailure);

  const { authCookies, internalAdapter } = await getAuth(env).$context;
  const token = cookies.get(authCookies.sessionToken.name);
  if (!token?.startsWith(locals.session.token + "."))
    return nativeRedirect(nativeFailure);
  const code = base64url(crypto.getRandomValues(new Uint8Array(32)));
  const value = nativeSession.parse({
    token,
    challenge: challenge.data,
    userId: locals.session.userId,
  });
  try {
    await internalAdapter.createVerificationValue({
      identifier: "native-auth:" + code,
      value: await symmetricEncrypt({
        key: env.BETTER_AUTH_SECRET,
        data: JSON.stringify(value),
      }),
      expiresAt: new Date(Date.now() + 60_000),
    });
  } catch {
    return nativeRedirect(nativeFailure);
  } finally {
    cookies.delete(cookie, { path: "/" });
    cookies.delete(authCookies.sessionToken.name, { path: "/" });
  }
  return nativeRedirect("shaxda://auth?code=" + code);
};
