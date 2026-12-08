import { listBlockedUsernames } from "@shaxda/db";
import { moderationEndpoints } from "@shaxda/shared/api";
import { activeOwner, database, route } from "../../_http";

export const GET = route(moderationEndpoints[1], async (event) => {
  const user = activeOwner(event.locals);
  const names = await listBlockedUsernames(database(event), user.id);
  return { blocked: names.map((username) => ({ username })) };
});
