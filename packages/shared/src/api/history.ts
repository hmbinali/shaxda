import { z } from "zod";
import { historyFilterSchema, parseHistoryCursor } from "../history/schemas";
import { matchPayloadSchema } from "../match";
import { matchRatingViewSchema } from "../rating";
import {
  matchIdSchema,
  matchModeSchema,
  gameEndReasonSchema,
} from "../schemas";
import {
  type ApiEndpoint,
  type ViewObject,
  countSchema,
  emptyRequest,
  epochMsSchema,
  outcomeSchema,
  participant,
  nextCursorSchema,
  ownerErrors,
  paginationQuerySchema,
} from "./common";

const historyToken = z
  .string()
  .refine((value) => parseHistoryCursor(value) !== null);
export const historyQuerySchema = paginationQuerySchema.extend({
  filter: historyFilterSchema,
  cursor: historyToken.optional().catch(undefined),
  limit: paginationQuerySchema.shape.limit.default(20),
});
export const historyRequest = { ...emptyRequest, query: historyQuerySchema };

export function savedMatchFields(object: ViewObject) {
  const [, held, skipped, processed] = matchRatingViewSchema.options;
  return {
    id: matchIdSchema,
    mode: matchModeSchema,
    rated: z.boolean(),
    endReason: gameEndReasonSchema,
    onlineEndReason: matchPayloadSchema.shape.onlineEndReason,
    startedAt: epochMsSchema,
    endedAt: epochMsSchema,
    ratingDecision: z
      .discriminatedUnion("status", [
        object({ status: held.shape.status }),
        object({ status: skipped.shape.status, reason: skipped.shape.reason }),
        object({ status: processed.shape.status }),
      ])
      .nullable(),
    ratingCorrected: z.boolean(),
  };
}
export const piecesSchema = z.int().min(0).max(12);

function history(object: ViewObject) {
  return object({
    filter: historyFilterSchema.unwrap(),
    rows: z
      .array(
        object({
          ...savedMatchFields(object),
          result: outcomeSchema,
          piecesLeft: piecesSchema,
          opponentPiecesLeft: piecesSchema,
          opponent: participant(object),
        }),
      )
      .max(50),
    summary: object({
      games: countSchema,
      wins: countSchema,
      losses: countSchema,
      draws: countSchema,
      recent: z.array(outcomeSchema).max(20),
    }).nullable(),
    nextCursor: nextCursorSchema.pipe(historyToken.nullable()),
  });
}
export const historySchema = history(z.strictObject);
export const historyReadSchema = history(z.object);
export const historyEndpoints = [
  {
    id: "history",
    method: "GET",
    path: "/api/v1/history",
    auth: "owner",
    request: historyRequest,
    response: historySchema,
    read: historyReadSchema,
    errors: ownerErrors,
    spec: "H2 §3.1–3.4",
  },
] as const satisfies readonly ApiEndpoint[];
