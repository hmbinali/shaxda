import { errorEnvelopeSchema } from "@shaxda/shared/api";
import { building } from "$app/environment";
import { messages } from "@shaxda/i18n";
import { render } from "svelte/server";
import { svelteKitHandler } from "better-auth/svelte-kit";
import type { Handle } from "@sveltejs/kit";
import PageMeta from "$components/PageMeta.svelte";
import StoreLinks from "$lib/landing/StoreLinks.svelte";
import { getAuth } from "$lib/server/auth";
import {
  accountDeletePath,
  resolveAccountSession,
  restrictPendingAccount,
} from "$lib/server/auth/deletion";
import { pageLanguage } from "$lib/site/pageLanguage";

const bypassAuthHook = new Set([
  // Active beacons resolve their session only after the request guards pass.
  "/api/analytics/active",
  "/api/analytics/event",
  // App association files are static JSON. A D1 failure must not stop iOS
  // and Android from verifying the domain.
  "/.well-known/apple-app-site-association",
  "/.well-known/assetlinks.json",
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

  const path = event.route.id;
  if (path === "/local" || path === "/online") {
    const { title, description } =
      path === "/local" ? messages.so.localGame : messages.so.onlineGame;
    return resolve(event, {
      transformPageChunk: ({ html }) => {
        if (!html.includes("</head>")) return html;
        const preview = render(PageMeta, {
          props: { title, description, path },
        }).head;
        // Invite links share the static /online shell regardless of the room query.
        const banner = render(StoreLinks).head;
        return html.replace(
          "</head>",
          () =>
            `<template id="game-head-start"></template>${preview}${banner}<template id="game-head-end"></template></head>`,
        );
      },
    });
  }

  const routeId = event.route.id ?? "";
  const isApiV1 = routeId.startsWith("/api/v1/");
  event.locals.sessionIndependentLeaderboard =
    event.request.method === "GET" &&
    (routeId === "/api/v1/leaderboard" ||
      routeId === "/api/v1/leaderboard/active" ||
      routeId === "/api/v1/leaderboard/points");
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
