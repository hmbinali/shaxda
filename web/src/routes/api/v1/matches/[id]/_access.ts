import { readMatchForViewer } from "@shaxda/db";
import type { RequestEvent } from "@sveltejs/kit";
import { database, reject } from "../../_http";

export async function visibleMatch(event: RequestEvent, id: string) {
  const { session, user, pendingDeletion } = event.locals;
  const viewer =
    !pendingDeletion && user?.username && session?.userId === user.id
      ? user.id
      : null;
  const db = database(event);
  const result = await readMatchForViewer(db, id, viewer);
  if (result.kind === "missing") reject("match-not-found");
  return { db, viewer, ...result };
}
