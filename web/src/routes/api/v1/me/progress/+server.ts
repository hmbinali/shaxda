import { readOwnerProgress } from "@shaxda/db";
import { progressionEndpoints } from "@shaxda/shared/api";
import { PROGRESSION_V } from "@shaxda/shared/progression";
import { activeOwner, database, route } from "../../_http";

export const GET = route(progressionEndpoints[0], async (event) => {
  const user = activeOwner(event.locals);
  const asOf = Date.now();
  const base = {
    progressionV: PROGRESSION_V,
    asOf,
    firstName: user.username,
    equipped: { board: "asal", stones: "qori" },
  };
  if (event.platform?.env.PROGRESSION_ENABLED !== "true")
    return { ...base, level: 1 };
  return {
    ...base,
    ...(await readOwnerProgress(database(event), user.id, asOf)),
  };
});
