import { profileReadSchema } from "@shaxda/shared/api";
import { boardIdSchema } from "@shaxda/shared/progression-view";
import { z } from "zod";

// A cached appearance from a newer build can name an unknown board. Map
// just that id to Asal; the v1 reader still validates the complete profile.
const futureBoard = z.looseObject({
  equipped: z.looseObject({
    board: z
      .string()
      .min(1)
      .refine((id) => !boardIdSchema.safeParse(id).success),
  }),
});

/** Project the already available v1 profile, including its public progression
 * fields, before passing anything to the offscreen React tree. */
export function readProfileShareData(payload: unknown) {
  const cached = futureBoard.safeParse(payload);
  const { profile, record, level, title, equipped } = profileReadSchema.parse(
    cached.success
      ? { ...cached.data, equipped: { ...cached.data.equipped, board: "asal" } }
      : payload,
  );
  return {
    username: profile.username,
    title,
    level,
    rank: record.kind === "rated" ? record.rank : null,
    wins: record.kind === "rated" ? record.wins : 0,
    equipped,
  };
}

export type ProfileShareData = ReturnType<typeof readProfileShareData>;
