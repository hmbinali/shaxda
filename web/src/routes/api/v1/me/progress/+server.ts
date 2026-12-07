import { readEquippedCosmetics, readOwnerProgress } from "@shaxda/db";
import { BASE_EQUIPPED } from "@shaxda/shared";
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
  };
  if (event.platform?.env.PROGRESSION_ENABLED !== "true")
    return { ...base, level: 1, equipped: BASE_EQUIPPED };
  const db = database(event);
  const progress = await readOwnerProgress(db, user.id, asOf);
  return {
    ...base,
    ...progress,
    equipped: await readEquippedCosmetics(db, user.id, progress.level),
  };
});
