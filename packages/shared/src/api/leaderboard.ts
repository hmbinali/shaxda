import { z } from "zod";
import { titleSchema } from "../progression-view";
import {
  type ApiEndpoint,
  type ViewObject,
  countSchema,
  emptyRequest,
  epochMsSchema,
  formSchema,
  invalidRequest,
  nextCursorSchema,
  paginationQuerySchema,
  publicProfileFields,
  selectedAvatar,
  streak,
  unavailable,
} from "./common";
import { pendingAccount } from "./me";

const leaderboardKey = z.tuple([z.literal(1), z.number(), z.int().positive()]);
export const leaderboardCursorSchema = z
  .string()
  .max(96)
  .regex(/^[A-Za-z0-9_-]+$/)
  .refine((token) => {
    try {
      const json = atob(token.replaceAll("-", "+").replaceAll("_", "/"));
      return leaderboardKey.safeParse(JSON.parse(json)).success;
    } catch {
      return false;
    }
  });
export const leaderboardQuerySchema = paginationQuerySchema.extend({
  cursor: leaderboardCursorSchema.optional(),
  limit: paginationQuerySchema.shape.limit.default(50),
});
export const leaderboardRequest = {
  ...emptyRequest,
  query: leaderboardQuerySchema,
};
function listingRow(object: ViewObject) {
  return object({
    ...publicProfileFields,
    rank: z.int().positive(),
    rating: z.int(),
    ratedGames: z.int().min(10),
    wins: countSchema,
    losses: countSchema,
    draws: countSchema,
    streak: streak(object),
    form: formSchema,
    title: titleSchema.optional(),
  }).refine(selectedAvatar);
}
function leaderboard(object: ViewObject) {
  return object({
    rows: z.array(listingRow(object)).max(50),
    nextCursor: nextCursorSchema.pipe(leaderboardCursorSchema.nullable()),
    asOf: epochMsSchema,
    maintenance: z.boolean(),
  });
}
function standing(object: ViewObject) {
  const row = listingRow(object);
  const ranked = object({
    kind: z.literal("ranked"),
    rank: z.int().positive(),
    row,
    above: z.array(row).max(3),
    below: z.array(row).max(3),
  });
  const reason = z.enum(["tooFewGames", "provisional", "inactive", "excluded"]);
  const unranked = object({
    kind: z.literal("unranked"),
    rating: z.int().nullable(),
    provisional: z.boolean(),
    ratedGames: countSchema,
    reasons: z
      .array(reason)
      .min(1)
      .max(4)
      .refine((values) =>
        values.every(
          (value, i) =>
            i === 0 ||
            reason.options.indexOf(value) >
              reason.options.indexOf(values[i - 1]!),
        ),
      ),
  });
  return z.discriminatedUnion("status", [
    object({
      status: z.literal("signedOut"),
      account: pendingAccount(object).nullable(),
    }),
    object({
      status: z.literal("incomplete"),
      account: object({ status: z.literal("incomplete") }),
    }),
    object({
      status: z.literal("complete"),
      account: object({
        status: z.literal("complete"),
        ...publicProfileFields,
      }).refine(selectedAvatar),
      asOf: epochMsSchema,
      maintenance: z.boolean(),
      standing: z.discriminatedUnion("kind", [ranked, unranked]),
    }),
  ]);
}
function mostActive(object: ViewObject) {
  return object({
    asOf: epochMsSchema,
    maintenance: z.boolean(),
    rows: z
      .array(
        object({ ...publicProfileFields, games: z.int().positive() }).refine(
          selectedAvatar,
        ),
      )
      .max(20),
  });
}
export const leaderboardSchema = leaderboard(z.strictObject);
export const leaderboardReadSchema = leaderboard(z.object);
export const standingSchema = standing(z.strictObject);
export const standingReadSchema = standing(z.object);
export const mostActiveSchema = mostActive(z.strictObject);
export const mostActiveReadSchema = mostActive(z.object);
const errors = [invalidRequest, unavailable] as const;
export const leaderboardEndpoints = [
  {
    id: "leaderboard",
    method: "GET",
    path: "/api/v1/leaderboard",
    auth: "public",
    request: leaderboardRequest,
    response: leaderboardSchema,
    read: leaderboardReadSchema,
    errors,
    spec: "R3 §3.1–3.4, R5 §3.3, G1 §3.4",
  },
  {
    id: "leaderboardMe",
    method: "GET",
    path: "/api/v1/leaderboard/me",
    auth: "session",
    request: emptyRequest,
    response: standingSchema,
    read: standingReadSchema,
    errors,
    spec: "R3 §3.5, R5 §3.3",
  },
  {
    id: "mostActive",
    method: "GET",
    path: "/api/v1/leaderboard/active",
    auth: "public",
    request: emptyRequest,
    response: mostActiveSchema,
    read: mostActiveReadSchema,
    errors,
    spec: "R3 §4.6 (Should)",
  },
] as const satisfies readonly ApiEndpoint[];
