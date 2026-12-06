import { claimUsername } from "@shaxda/db";
import { accountEndpoints } from "@shaxda/shared/api";
import { database, owner, reject, route } from "../../_http";

export const POST = route(accountEndpoints[0], async (event, { body }) => {
  if (event.locals.pendingDeletion) reject("account-pending-deletion");
  const { user } = owner(event.locals);
  const result = await claimUsername(
    database(event),
    user.id,
    body.username,
    body.avatarMode,
  );
  if (result.kind === "missing") reject("signed-out");
  if (result.kind !== "claimed") reject(result.kind);
  return { username: body.username };
});
