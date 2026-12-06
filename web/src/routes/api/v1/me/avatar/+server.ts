import { setAvatarMode } from "@shaxda/db";
import { accountEndpoints } from "@shaxda/shared/api";
import { activeOwner, database, reject, route } from "../../_http";

export const PATCH = route(accountEndpoints[2], async (event, { body }) => {
  const user = activeOwner(event.locals);
  const result = await setAvatarMode(database(event), user.id, body.avatarMode);
  if (result.kind === "missing") reject("signed-out");
  return { saved: true };
});
