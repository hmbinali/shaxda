import { building } from "$app/environment";
import { svelteKitHandler } from "better-auth/svelte-kit";
import type { Handle } from "@sveltejs/kit";
import { getAuth } from "$lib/server/auth";
import { renderGameHead } from "$lib/site/metadata";

export const handle: Handle = async ({ event, resolve }) => {
  const resolvePage = (request: typeof event) =>
    resolve(request, {
      transformPageChunk: ({ html }) => {
        const gameHead = renderGameHead(request.url.pathname);
        return gameHead
          ? html.replace("</head>", () => `${gameHead}\n  </head>`)
          : html;
      },
    });
  if (building) return resolvePage(event);

  const env = event.platform?.env;
  if (env === undefined) {
    throw new Error("Cloudflare platform environment is unavailable.");
  }

  const auth = getAuth(env);
  const resolved = await auth.api.getSession({
    headers: event.request.headers,
  });
  event.locals.session = resolved?.session ?? null;
  event.locals.user = resolved?.user ?? null;

  return svelteKitHandler({ event, resolve: resolvePage, auth, building });
};
