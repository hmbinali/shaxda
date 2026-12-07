import { z } from "zod";
import { titleSchema } from "../progression-view";
import {
  type ApiEndpoint,
  type ViewObject,
  countSchema,
  emptyRequest,
  epochMsSchema,
  invalidRequest,
  ownerErrors,
  publicProfileFields,
  selectedAvatar,
  unavailable,
} from "./common";

const periodSchema = z.enum(["day", "week", "month"]);
export const periodPointsRequest = {
  ...emptyRequest,
  query: z.strictObject({ period: periodSchema }),
};

// Signal a rebuild or the kill switch alongside the G1 §3.4 JSON body.
export const periodBoardStateHeader = "X-Shaxda-Period-Board-State";

function periodBoard(object: ViewObject) {
  const avatar = object({
    mode: publicProfileFields.avatarMode,
    imageUrl: publicProfileFields.imageUrl,
    color: publicProfileFields.avatarColor,
    initial: publicProfileFields.initial,
  }).refine(({ mode, imageUrl }) =>
    selectedAvatar({ avatarMode: mode, imageUrl }),
  );
  return object({
    period: periodSchema,
    startMs: epochMsSchema,
    endMs: epochMsSchema,
    asOf: epochMsSchema,
    rows: z
      .array(
        object({
          rank: z.int().min(1).max(100),
          username: publicProfileFields.username,
          avatar,
          title: titleSchema,
          dhibco: z.int().positive(),
          games: z.int().positive(),
        }),
      )
      .max(100),
  }).refine(({ startMs, endMs, asOf }) => startMs <= asOf && asOf < endMs);
}

export const periodBoardSchema = periodBoard(z.strictObject);
export const ownerPeriodPointsSchema = z.strictObject({
  dhibco: countSchema,
  games: countSchema,
});

export const periodPointsEndpoints = [
  {
    id: "periodBoard",
    method: "GET",
    path: "/api/v1/leaderboard/points",
    auth: "public",
    request: periodPointsRequest,
    response: periodBoardSchema,
    read: periodBoard(z.object),
    errors: [invalidRequest, unavailable],
    spec: "G1 §3.4–3.5, §4.4–4.5, §6",
  },
  {
    id: "ownerPeriodPoints",
    method: "GET",
    path: "/api/v1/leaderboard/points/me",
    auth: "owner",
    request: periodPointsRequest,
    response: ownerPeriodPointsSchema,
    read: ownerPeriodPointsSchema.strip(),
    errors: [...ownerErrors, { status: 403, code: "progressionDisabled" }],
    spec: "G1 §3.4–3.5, §4.5, §5–6",
  },
] as const satisfies readonly ApiEndpoint[];
