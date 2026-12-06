import { z } from "zod";
import { matchPayloadSchema } from "../match";
import { matchIdSchema, gameEndReasonSchema } from "../schemas";
import { playerProgressViewSchema } from "../progression-view";
import { absentProgressFields } from "./progression";
import {
  type ApiEndpoint,
  type ViewObject,
  countSchema,
  epochMsSchema,
  formSchema,
  invalidRequest,
  outcomeSchema,
  participant,
  playerMissing,
  playerRequest,
  publicProfile,
  streak,
  unavailable,
} from "./common";

const daysSchema = z.union([z.literal(7), z.literal(30), z.literal(90)]);
export const profileQuerySchema = z.strictObject({
  days: z
    .union([z.enum(["7", "30", "90"]).transform(Number), daysSchema])
    .pipe(daysSchema)
    .catch(30),
});
export const profileRequest = { ...playerRequest, query: profileQuerySchema };

function ratingHistory(object: ViewObject) {
  const point = object({
    matchId: matchIdSchema,
    endedAt: epochMsSchema,
    result: outcomeSchema,
    before: z.int(),
    after: z.int(),
    change: z.int(),
    peak: z.boolean(),
  });
  return z.discriminatedUnion("kind", [
    object({ kind: z.literal("notRated") }),
    object({ kind: z.literal("unavailable") }),
    object({
      kind: z.literal("window"),
      days: daysSchema,
      windowStart: epochMsSchema,
      asOf: epochMsSchema,
      games: countSchema,
      high: z.int().nullable(),
      low: z.int().nullable(),
      start: object({
        rating: z.int(),
        at: epochMsSchema,
        beforeWindow: z.boolean(),
      }).nullable(),
      points: z.array(point).max(99),
      peak: object({
        rating: z.int(),
        endedAt: epochMsSchema.nullable(),
        inWindow: z.boolean(),
      }),
    }),
  ]);
}
function headToHead(object: ViewObject) {
  const games = object({
    games: countSchema,
    viewerWins: countSchema,
    targetWins: countSchema,
    draws: countSchema,
  });
  const unavailable = object({ kind: z.literal("unavailable") });
  return z.union([
    z.null(),
    unavailable,
    object({
      rated: games,
      friendly: games,
      lastMeeting: object({
        matchId: matchIdSchema,
        endedAt: epochMsSchema,
        result: outcomeSchema,
        rated: z.boolean(),
      }).nullable(),
      rating: z.union([
        unavailable,
        object({
          viewer: z.int(),
          target: z.int(),
          difference: z.int(),
          viewerProvisional: z.boolean(),
          targetProvisional: z.boolean(),
        }),
      ]),
    }),
  ]);
}
function profileRecord(object: ViewObject) {
  return z.discriminatedUnion("kind", [
    object({ kind: z.literal("notRated") }),
    object({
      kind: z.literal("rated"),
      rating: z.int(),
      peak: z.int(),
      provisional: z.boolean(),
      rank: z.int().positive().nullable(),
      games: z.int().positive(),
      wins: countSchema,
      losses: countSchema,
      draws: countSchema,
      winRatePercent: z.int().min(0).max(100),
      streak: streak(object),
      bestWinStreak: countSchema,
      form: formSchema,
    }),
  ]);
}
function profileStats(object: ViewObject) {
  return z.discriminatedUnion("kind", [
    object({ kind: z.literal("none") }),
    object({ kind: z.literal("incomplete"), missingGames: z.int().positive() }),
    object({
      kind: z.literal("complete"),
      captures: countSchema,
      capturesPerGame: z.number().nonnegative(),
      jare: countSchema,
      repeatedJare: countSchema,
      averageDurationMs: z.number().nonnegative(),
      fastestWinMs: countSchema.nullable(),
      winsByStartingSeat: object({
        started: countSchema,
        otherStarted: countSchema,
      }),
      winsByFirstAdvantage: object({
        own: countSchema,
        opponent: countSchema,
        undecided: countSchema,
      }),
      comebackWins: countSchema,
      drawsByType: object({
        drawTermination: countSchema,
        forcedJareSpaceMaking: countSchema,
        bothBlocked: countSchema,
      }),
    }),
  ]);
}
function profileMatch(object: ViewObject) {
  return object({
    matchId: matchIdSchema,
    href: z.templateLiteral(["/match/", matchIdSchema]),
    outcome: outcomeSchema,
    reason: z.union([
      gameEndReasonSchema,
      matchPayloadSchema.shape.onlineEndReason.unwrap(),
    ]),
    endedAt: epochMsSchema,
    opponent: participant(object),
    rating: z.union([
      object({ kind: z.enum(["pending", "held", "notCounted", "removed"]) }),
      object({ kind: z.literal("processed"), delta: z.int() }),
      z.null(),
    ]),
    corrected: z.boolean(),
  }).refine(({ matchId, href }) => href === `/match/${matchId}`, {
    path: ["href"],
  });
}
function profile(
  object: ViewObject,
  progress:
    | typeof playerProgressViewSchema
    | ReturnType<typeof playerProgressViewSchema.strip>,
) {
  const fields = {
    profile: publicProfile(object),
    isOwner: z.boolean(),
    ratingsUpdating: z.boolean(),
    record: profileRecord(object),
    matches: z.array(profileMatch(object)).max(10),
    stats: profileStats(object),
    headToHead: headToHead(object),
    ratingHistory: ratingHistory(object),
  };
  return z
    .union([
      progress.safeExtend(fields),
      object({ ...fields, ...absentProgressFields }),
    ])
    .refine(({ isOwner, headToHead }) => !isOwner || headToHead === null, {
      path: ["headToHead"],
    });
}
export const profileSchema = profile(z.strictObject, playerProgressViewSchema);
export const profileReadSchema = profile(
  z.object,
  playerProgressViewSchema.strip(),
);
export const profileEndpoints = [
  {
    id: "profile",
    method: "GET",
    path: "/api/v1/players/:username",
    auth: "public",
    request: profileRequest,
    response: profileSchema,
    read: profileReadSchema,
    errors: [invalidRequest, playerMissing, unavailable],
    spec: "R4 §3.2–3.5, R5 §3.2, G1 §3.4",
  },
] as const satisfies readonly ApiEndpoint[];
