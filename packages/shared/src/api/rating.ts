import { z } from "zod";
import {
  matchRatingViewSchema,
  playerRatingReadSchema,
  playerRatingViewSchema,
} from "../rating";
import {
  absentProgressFields,
  publicProgressSchema,
  publicProgressReadSchema,
} from "./progression";
import {
  type ApiEndpoint,
  invalidRequest,
  matchMissing,
  matchRequest,
  playerMissing,
  playerRequest,
  unavailable,
} from "./common";

export { matchRatingViewSchema };
const [pending, held, skipped, processed] = matchRatingViewSchema.options;
const seats = processed.shape.seats;
export const matchRatingReadSchema = z.discriminatedUnion("status", [
  pending.strip(),
  held.strip(),
  skipped.strip(),
  processed.strip().extend({
    seats: seats
      .strip()
      .extend({ A: seats.shape.A.strip(), B: seats.shape.B.strip() }),
  }),
]);
const [unrated, rated] = playerRatingViewSchema.options;
export const playerRatingWithProgressSchema = z.union([
  playerRatingViewSchema,
  publicProgressSchema.safeExtend(unrated.shape),
  publicProgressSchema.safeExtend(rated.shape),
]);
export const playerRatingWithProgressReadSchema = z.union([
  publicProgressReadSchema.safeExtend(unrated.shape),
  publicProgressReadSchema.safeExtend(rated.shape),
  playerRatingReadSchema.and(z.object(absentProgressFields)),
]);

export const ratingEndpoints = [
  {
    id: "matchRating",
    method: "GET",
    path: "/api/v1/matches/:id/rating",
    auth: "public",
    request: matchRequest,
    response: matchRatingViewSchema,
    read: matchRatingReadSchema,
    errors: [invalidRequest, matchMissing, unavailable],
    spec: "R1 §3.3, §5, R2 §4.5",
  },
  {
    id: "playerRating",
    method: "GET",
    path: "/api/v1/players/:username/rating",
    auth: "public",
    request: playerRequest,
    response: playerRatingWithProgressSchema,
    read: playerRatingWithProgressReadSchema,
    errors: [invalidRequest, playerMissing, unavailable],
    spec: "R1 §3.3, G1 §3.4",
  },
] as const satisfies readonly ApiEndpoint[];
