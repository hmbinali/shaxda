import { errorEnvelopeSchema } from "@shaxda/shared/api";
import { building } from "$app/environment";
import { svelteKitHandler } from "better-auth/svelte-kit";
import type { Handle } from "@sveltejs/kit";
import { getAuth } from "$lib/server/auth";
import {
  accountDeletePath,
  resolveAccountSession,
  restrictPendingAccount,
} from "$lib/server/auth/deletion";
import { pageLanguage } from "$lib/site/pageLanguage";

const bypassAuthHook = new Set([
  "/local",
  "/online",
  // Active beacons resolve their session only after the request guards pass.
  "/api/analytics/active",
  "/api/analytics/event",
]);
const matchHistoryRouteIds = new Set(["/history", "/match/[id]"]);

export const handle: Handle = async ({ event, resolve: resolveRequest }) => {
  // Every page names its language in <html lang>. Any other page transform
  // passed here runs first, so the two compose.
  const resolve: typeof resolveRequest = (request, options) =>
    resolveRequest(request, {
      ...options,
      transformPageChunk: async (chunk) => {
        const html = (await options?.transformPageChunk?.(chunk)) ?? chunk.html;
        return html.replace(
          "%shaxda.lang%",
          pageLanguage(request.url.pathname),
        );
      },
    });
  event.locals.session = null;
  event.locals.user = null;
  event.locals.pendingDeletion = undefined;

  const routeId = event.route.id ?? "";
  const isApiV1 = routeId.startsWith("/api/v1/");
  event.locals.sessionIndependentLeaderboard =
    event.request.method === "GET" &&
    (routeId === "/api/v1/leaderboard" ||
      routeId === "/api/v1/leaderboard/active");
  if (event.locals.sessionIndependentLeaderboard) {
    return resolveRequest(event);
  }

  if (building || bypassAuthHook.has(event.route.id ?? "")) {
    return resolve(event);
  }
  if (event.route.id === accountDeletePath) {
    event.setHeaders({
      "cache-control": "no-store",
      "x-robots-tag": "noindex",
    });
  }

  const env = event.platform?.env;
  let resolved;
  try {
    if (!env)
      throw new Error("Cloudflare platform environment is unavailable.");
    resolved = await resolveAccountSession(env, event.request.headers);
  } catch (error) {
    if (!isApiV1) throw error;
    return Response.json(
      errorEnvelopeSchema.parse({ error: { code: "service-unavailable" } }),
      {
        status: 503,
        headers: { "cache-control": "private, no-store" },
      },
    );
  }
  event.locals.session = resolved?.session ?? null;
  event.locals.user = resolved?.user ?? null;
  if (resolved?.dueAt != null) {
    event.locals.pendingDeletion = { dueAt: resolved.dueAt };
    if (!isApiV1) {
      const restricted = restrictPendingAccount(event);
      if (restricted) return restricted;
    }
  }

  if (isApiV1) return resolveRequest(event);

  const response = await svelteKitHandler({
    event,
    resolve,
    auth: getAuth(env),
    building,
  });
  // SvelteKit can skip page loads on partial data requests, including redirects.
  if (
    matchHistoryRouteIds.has(event.route.id ?? "") &&
    response.headers.get("cache-control") !== "no-store"
  ) {
    const headers = new Headers(response.headers);
    headers.set("cache-control", "no-store");
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  }
  return response;
};
