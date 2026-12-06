import { cancelDeletion } from "@shaxda/db";
import { accountEndpoints } from "@shaxda/shared/api";
import { database, owner, reject, route } from "../../../_http";

export const POST = route(accountEndpoints[5], async (event) => {
  const { user } = owner(event.locals);
  if (!(await cancelDeletion(database(event), user.id, Date.now())))
    reject("tooLateToCancel");
  return { cancelled: true };
});
