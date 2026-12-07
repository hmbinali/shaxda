import { readOwnerProgress, upsertEquippedCosmetics } from "@shaxda/db";
import { canEquipCosmetic } from "@shaxda/shared";
import { progressionEndpoints } from "@shaxda/shared/api";
import { activeOwner, database, reject, route } from "../../_http";

export const PUT = route(progressionEndpoints[1], async (event, { body }) => {
  const user = activeOwner(event.locals);
  if (event.platform?.env.PROGRESSION_ENABLED !== "true")
    reject("progressionDisabled");
  const db = database(event);
  const now = Date.now();
  const { level } = await readOwnerProgress(db, user.id, now);
  if (
    !canEquipCosmetic(level, "board", body.board) ||
    !canEquipCosmetic(level, "stones", body.stones)
  )
    reject("cosmeticLocked");
  await upsertEquippedCosmetics(db, user.id, body, now);
  return { equipped: body };
});
