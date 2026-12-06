import { z } from "zod";
import { type ViewObject, countSchema } from "./common";

function matchStats(object: ViewObject) {
  const seat = object({
    captures: countSchema,
    jare: countSchema,
    repeatedJare: countSchema,
    movementTurns: countSchema,
    comeback: z.boolean(),
  });
  return z.discriminatedUnion("kind", [
    object({ kind: z.literal("ok"), seats: object({ A: seat, B: seat }) }),
    object({ kind: z.literal("unavailable") }),
  ]);
}
export const matchStatsSchema = matchStats(z.strictObject);
export const matchStatsReadSchema = matchStats(z.object);
