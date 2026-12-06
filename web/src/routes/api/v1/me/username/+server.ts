import { changeUsername } from "@shaxda/db";
import { accountEndpoints } from "@shaxda/shared/api";
import { activeOwner, database, reject, route } from "../../_http";

export const PATCH = route(accountEndpoints[1], async (event, { body }) => {
  const user = activeOwner(event.locals);
  const result = await changeUsername(database(event), user.id, body.username);
  if (result.kind === "missing") reject("signed-out");
  if (result.kind === "incomplete") reject("incomplete-account");
  if (result.kind !== "changed") reject(result.kind);
  return { username: body.username };
});
