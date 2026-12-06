import { z } from "zod";
import { equippedSchema, ownerProgressSchema } from "../progression-view";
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
};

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
] as const satisfies readonly ApiEndpoint[];
