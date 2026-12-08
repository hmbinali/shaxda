import { error, fail } from "@sveltejs/kit";
import {
  dismissReports,
  forceRename,
  listOpenReports,
  parseReportKey,
} from "@shaxda/db";
import { requireAdmin } from "$lib/server/admin";
import type { Actions, PageServerLoad } from "./$types";

// UGC safety operator page (docs/mobile/release/ugc-safety.md §6.1).
export const prerender = false;

export const load = (async ({ locals, platform, setHeaders, url }) => {
  setHeaders({ "cache-control": "no-store", "x-robots-tag": "noindex" });
  const env = platform?.env;
  requireAdmin(locals, env, url);
  if (!env?.DB) error(503);
  return { groups: await listOpenReports(env.DB) };
}) satisfies PageServerLoad;

async function readTarget(request: Request) {
  const form = await request.formData();
  const key = form.get("key");
  return typeof key === "string" ? parseReportKey(key) : null;
}

export const actions = {
  dismiss: async ({ locals, platform, request, url }) => {
    const env = platform?.env;
    const operator = requireAdmin(locals, env, url);
    if (!env?.DB) error(503);
    const target = await readTarget(request);
    if (target === null) return fail(400, { error: "invalid" as const });
    const count = await dismissReports(env.DB, operator.id, target, Date.now());
    return { done: "dismissed" as const, count };
  },
  rename: async ({ locals, platform, request, url }) => {
    const env = platform?.env;
    const operator = requireAdmin(locals, env, url);
    if (!env?.DB) error(503);
    const target = await readTarget(request);
    if (target?.kind !== "account")
      return fail(400, { error: "invalid" as const });
    const result = await forceRename(
      env.DB,
      operator.id,
      target.userId,
      Date.now(),
    );
    if (result.kind === "missing")
      return fail(404, { error: "missing" as const });
    return { done: "renamed" as const, username: result.username };
  },
} satisfies Actions;
