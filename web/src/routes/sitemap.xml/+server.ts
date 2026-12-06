import { renderSitemap } from "$lib/site/crawl";
import type { RequestHandler } from "./$types";

export const prerender = true;

export const GET: RequestHandler = () =>
  new Response(renderSitemap(), {
    headers: { "content-type": "application/xml; charset=utf-8" },
  });
