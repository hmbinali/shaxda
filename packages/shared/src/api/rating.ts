import { z } from "zod";
import { playerRatingWithProgressSchema } from "../progression-view";
import { matchRatingViewSchema, playerRatingReadSchema } from "../rating";
import { absentProgressFields } from "./progression";
import {
  type ApiEndpoint,
  invalidRequest,
  matchMissing,
  matchRequest,
  playerMissing,
  playerRequest,
  unavailable,
} from "./common";

export { matchRatingViewSchema, playerRatingWithProgressSchema };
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
const [, unratedProgress, ratedProgress] =
  playerRatingWithProgressSchema.options;
export const playerRatingWithProgressReadSchema = z.union([
  unratedProgress.strip(),
  ratedProgress.strip(),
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
