import { z } from "zod";
import { compactReplaySchema } from "../match";
import type { ViewObject } from "./common";

function replayView(
  object: ViewObject,
  replay:
    typeof compactReplaySchema | ReturnType<typeof compactReplaySchema.strip>,
) {
  return z.discriminatedUnion("kind", [
    object({
      kind: z.literal("ready"),
      rulesV: z.literal(1),
      replayV: compactReplaySchema.shape.v,
      replay,
    }),
    object({ kind: z.literal("unavailable") }),
  ]);
}
export const replaySchema = replayView(z.strictObject, compactReplaySchema);
export const replayReadSchema = replayView(
  z.object,
  compactReplaySchema.strip(),
);
