import { z } from "zod";
import { getAuth } from "$lib/server/auth";
import { canonicalAuthOrigin } from "$lib/server/auth/options";
import {
  pkce,
  nativeFailure,
  nativeHeaders,
  nativeRedirect,
} from "$lib/server/auth/native";
import type { RequestHandler } from "./$types";

export const prerender = false;
export const GET: RequestHandler = async ({ url, platform, request }) => {
  const challenge = pkce.safeParse(url.searchParams.get("challenge"));
  if (!challenge.success || url.searchParams.size !== 1)
    return new Response(null, { status: 400, headers: nativeHeaders });
  const env = platform?.env;
  if (!env?.APPLE_CLIENT_SECRET) return nativeRedirect(nativeFailure);
  const origin = canonicalAuthOrigin(env.AUTH_BASE_URL);
  // Forward Better Auth's state Set-Cookie to the browser that will receive
  // Apple's form_post. The default return/error destinations stay on our origin.
  const headers = new Headers({ "content-type": "application/json", origin });
  const ip = request.headers.get("cf-connecting-ip");
  if (ip) headers.set("cf-connecting-ip", ip);
  const response = await getAuth(env)
    .handler(
      new Request(origin + "/api/auth/sign-in/social", {
        method: "POST",
        headers,
        body: JSON.stringify({
          provider: "apple",
          disableRedirect: true,
          callbackURL:
            origin + "/auth/native/return?challenge=" + challenge.data,
          errorCallbackURL: origin + "/auth/native/return",
        }),
      }),
    )
    .catch(() => null);
  if (!response?.ok) return nativeRedirect(nativeFailure);
  const parsed = z
    .object({ url: z.url(), redirect: z.literal(false) })
    .safeParse(await response.json().catch(() => null));
  if (
    !parsed.success ||
    new URL(parsed.data.url).origin !== "https://appleid.apple.com"
  )
    return nativeRedirect(nativeFailure);
  const redirect = nativeRedirect(parsed.data.url);
  for (const cookie of response.headers.getSetCookie())
    redirect.headers.append("set-cookie", cookie);
  return redirect;
};
