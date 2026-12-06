import { z } from "zod";
import { playerRatingViewSchema } from "./rating";
import {
  LEVEL_THRESHOLDS,
  PROGRESSION_V,
  levelFromDhibco,
} from "./progression";

export const titleSchema = z.enum(["bilow", "tartame", "xeeldheere"]);

// Each id unlocks at its one-based position in the list.
export const BOARD_IDS = [
  "asal",
  "alwaax",
  "bacaad",
  "sabuurad",
  "dheri",
  "dermo",
  "badweyn",
  "marmar",
  "habeen",
  "dahab",
] as const;
export const STONE_IDS = [
  "qori",
  "quruurux",
  "dhoobo",
  "aleel",
  "kuul",
  "foox",
  "quraarad",
  "luul",
  "xiddig",
  "dahab",
] as const;

export const boardIdSchema = z.enum(BOARD_IDS);
export const stoneIdSchema = z.enum(STONE_IDS);
export const equippedSchema = z.strictObject({
  board: boardIdSchema,
  stones: stoneIdSchema,
});

export const playerProgressViewSchema = z
  .strictObject({
    title: titleSchema,
    // levelFromDhibco requires a nonnegative integer.
    dhibco: z.int().nonnegative({ abort: true }),
    level: z.int().min(1).max(LEVEL_THRESHOLDS.length),
  })
  .refine(({ dhibco, level }) => level === levelFromDhibco(dhibco).level, {
    path: ["level"],
  });

export const playerRatingWithProgressSchema = z.union([
  playerRatingViewSchema,
  playerProgressViewSchema.safeExtend(playerRatingViewSchema.options[0].shape),
  playerProgressViewSchema.safeExtend(playerRatingViewSchema.options[1].shape),
]);

export const ownerProgressSchema = playerProgressViewSchema
  .safeExtend({
    progressionV: z.literal(PROGRESSION_V),
    nextAt: z.int().nullable(),
    equipped: equippedSchema,
    firstName: z.string().trim().min(1).max(64),
    asOf: z.int().nonnegative(),
  })
  .refine(({ dhibco, nextAt }) => nextAt === levelFromDhibco(dhibco).nextAt, {
    path: ["nextAt"],
  })
  .refine(({ equipped, level }) => BOARD_IDS.indexOf(equipped.board) < level, {
    path: ["equipped", "board"],
  })
  .refine(({ equipped, level }) => STONE_IDS.indexOf(equipped.stones) < level, {
    path: ["equipped", "stones"],
  });

export type PlayerProgressView = z.infer<typeof playerProgressViewSchema>;
export type OwnerProgress = z.infer<typeof ownerProgressSchema>;
export type Equipped = z.infer<typeof equippedSchema>;
export type BoardId = z.infer<typeof boardIdSchema>;
export type StoneId = z.infer<typeof stoneIdSchema>;
