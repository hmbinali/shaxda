import { renderRobots } from "$lib/site/crawl";
import type { RequestHandler } from "./$types";

export const prerender = true;

export const GET: RequestHandler = () =>
  new Response(renderRobots(), {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
