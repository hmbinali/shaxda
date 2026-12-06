import { z } from "zod";
import { matchPayloadSchema } from "../match";
import { playerIdSchema } from "../schemas";
import {
  type ApiEndpoint,
  type ViewObject,
  invalidRequest,
  matchMissing,
  matchRequest,
  outcomeSchema,
  participant,
  unavailable,
} from "./common";
import { piecesSchema, savedMatchFields } from "./history";
import { replayReadSchema, replaySchema } from "./replay";
import { matchStatsReadSchema, matchStatsSchema } from "./stats";

function matchDetail(
  object: ViewObject,
  replay: typeof replaySchema,
  stats: typeof matchStatsSchema,
) {
  const seat = object({
    participant: participant(object),
    result: outcomeSchema,
    piecesLeft: piecesSchema,
    captured: piecesSchema,
    isViewer: z.boolean(),
  });
  const { firstAdvantageSeat, firstAdvantageBy, winnerSeat, actionCount } =
    matchPayloadSchema.shape;
  return object({
    match: object({
      ...savedMatchFields(object),
      startingSeat: playerIdSchema,
      firstAdvantageSeat,
      firstAdvantageBy,
      winnerSeat,
      actionCount,
    }),
    visibility: z.enum(["public", "participants"]),
    viewerSeat: playerIdSchema.nullable(),
    players: object({ A: seat, B: seat }),
    replay,
    stats,
  })
    .refine(
      (value) =>
        value.match.rated === (value.visibility === "public") &&
        (value.match.rated || value.viewerSeat !== null) &&
        value.players.A.isViewer === (value.viewerSeat === "A") &&
        value.players.B.isViewer === (value.viewerSeat === "B"),
    )
    .refine(
      ({ replay, match }) =>
        replay.kind !== "ready" ||
        (replay.replay.s === match.startingSeat &&
          replay.replay.a.length === match.actionCount),
      { path: ["replay"] },
    );
}
export const matchDetailSchema = matchDetail(
  z.strictObject,
  replaySchema,
  matchStatsSchema,
);
export const matchDetailReadSchema = matchDetail(
  z.object,
  replayReadSchema,
  matchStatsReadSchema,
);
export const matchEndpoints = [
  {
    id: "matchDetail",
    method: "GET",
    path: "/api/v1/matches/:id",
    auth: "public",
    request: matchRequest,
    response: matchDetailSchema,
    read: matchDetailReadSchema,
    errors: [invalidRequest, matchMissing, unavailable],
    spec: "H2 §3–5, H3 §3.1, H4 §4.3, R2 §4.5",
  },
] as const satisfies readonly ApiEndpoint[];
