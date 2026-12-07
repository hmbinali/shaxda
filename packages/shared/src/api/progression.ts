import { z } from "zod";
import {
  equippedSchema,
  ownerProgressSchema,
  playerProgressViewSchema,
} from "../progression-view";
import {
  type ApiEndpoint,
  type ViewObject,
  emptyRequest,
  ownerErrors,
} from "./common";

export const absentProgressFields = {
  title: z.never().optional(),
  dhibco: z.never().optional(),
  level: z.never().optional(),
  equipped: z.never().optional(),
};

// Readers also accept cached G1a records from before public equipment shipped.
export const publicProgressSchema = playerProgressViewSchema.safeExtend({
  equipped: equippedSchema,
});
export const publicProgressReadSchema = playerProgressViewSchema
  .strip()
  .safeExtend({
    equipped: equippedSchema.strip().optional(),
  });

export const cosmeticsRequest = { ...emptyRequest, body: equippedSchema };
export const cosmeticsSavedSchema = z.strictObject({
  equipped: equippedSchema,
});
export const cosmeticsSavedReadSchema = z.object({
  equipped: equippedSchema.strip(),
});

// G1 §4.5 still supplies the base set to the owner when progression is disabled.
function disabledProgress(object: ViewObject) {
  const { progressionV, firstName, asOf } = ownerProgressSchema.shape;
  return object({
    progressionV,
    firstName,
    asOf,
    level: z.literal(1),
    equipped: object({ board: z.literal("asal"), stones: z.literal("qori") }),
    title: z.never().optional(),
    dhibco: z.never().optional(),
    nextAt: z.never().optional(),
  });
}
export const progressSchema = z.union([
  ownerProgressSchema,
  disabledProgress(z.strictObject),
]);
export const progressReadSchema = z.union([
  ownerProgressSchema.strip().safeExtend({ equipped: equippedSchema.strip() }),
  disabledProgress(z.object),
]);
export const progressionEndpoints = [
  {
    id: "progress",
    method: "GET",
    path: "/api/v1/me/progress",
    auth: "owner",
    request: emptyRequest,
    response: progressSchema,
    read: progressReadSchema,
    errors: ownerErrors,
    spec: "G1 §3.4, §4.5, §5 (G1a)",
  },
  {
    id: "equipCosmetics",
    method: "PUT",
    path: "/api/v1/me/cosmetics",
    auth: "owner",
    request: cosmeticsRequest,
    response: cosmeticsSavedSchema,
    read: cosmeticsSavedReadSchema,
    errors: [
      ...ownerErrors,
      { status: 403, code: "cosmeticLocked" },
      { status: 503, code: "progressionDisabled" },
    ],
    spec: "G1 §3.4, §4.2, §4.5",
  },
] as const satisfies readonly ApiEndpoint[];
