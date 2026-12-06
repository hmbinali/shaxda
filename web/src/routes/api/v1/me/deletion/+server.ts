import { requestDeletion } from "@shaxda/db";
import { normalizeUsername } from "@shaxda/shared";
import { accountEndpoints } from "@shaxda/shared/api";
import { database, owner, reject, route } from "../../_http";
import { checkReauth, clearReauth, recent, startReauth } from "./_reauth";

export const GET = route(accountEndpoints[3], async (event) => {
  const { user, session } = owner(event.locals);
  const now = Date.now();
  const dueAt = event.locals.pendingDeletion?.dueAt ?? null;
  const fresh = recent(session.createdAt, now);
  if (dueAt === null && !fresh) await startReauth(event, user.id, now);
  return {
    username: dueAt === null ? (user.username ?? null) : null,
    dueAt,
    now,
    recent: fresh,
  };
});

export const POST = route(accountEndpoints[4], async (event, { body }) => {
  const { user, session } = owner(event.locals);
  if (event.locals.pendingDeletion)
    return { dueAt: event.locals.pendingDeletion.dueAt };
  const now = Date.now();
  await checkReauth(event, user.id, session.createdAt, now);
  const confirmed = user.username
    ? normalizeUsername(body.confirm) === user.username
    : body.confirm.toLowerCase() === user.email.trim().toLowerCase();
  if (!confirmed) reject("confirmMismatch");
  const dueAt = await requestDeletion(database(event), user.id, now);
  if (dueAt === null) reject("requestFailed");
  clearReauth(event);
  return { dueAt };
});
