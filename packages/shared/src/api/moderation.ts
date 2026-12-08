import { z } from "zod";
import { usernameSchema } from "../account/username";
import { guestDisplayNameSchema, roomCodeSchema } from "../schemas";
import {
  type ApiEndpoint,
  emptyRequest,
  ownerErrors,
  playerMissing,
  playerParamsSchema,
} from "./common";

// UGC safety (docs/mobile/release/ugc-safety.md §7). No request carries a user
// id: the server resolves usernames and derives the reporter from the session.
export const reportReasonSchema = z.enum(["name", "behaviour", "other"]);
export const reportContextSchema = z.enum(["profile", "room"]);
export const reportTargetSchema = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("account"), username: usernameSchema }),
  z.strictObject({
    kind: z.literal("guest"),
    displayName: guestDisplayNameSchema,
    roomCode: roomCodeSchema,
  }),
]);
export const reportBodySchema = z
  .strictObject({
    target: reportTargetSchema,
    context: reportContextSchema,
    reason: reportReasonSchema,
  })
  // A guest seat exists only inside a room.
  .refine(
    ({ target, context }) => target.kind !== "guest" || context === "room",
    {
      path: ["context"],
    },
  );
export const reportRequest = { ...emptyRequest, body: reportBodySchema };

export const blockBodySchema = z.strictObject({ blocked: z.boolean() });
export const blockRequest = {
  ...emptyRequest,
  params: playerParamsSchema,
  body: blockBodySchema,
};

export const reportReceivedSchema = z.strictObject({
  received: z.literal(true),
});
export const reportReceivedReadSchema = reportReceivedSchema.strip();
export const blockListSchema = z.strictObject({
  blocked: z.array(z.strictObject({ username: usernameSchema })).max(200),
});
// Read schemas stay tolerant: a later server cap change must not break apps.
export const blockListReadSchema = z.object({
  blocked: z.array(z.object({ username: usernameSchema })),
});
export const blockSavedSchema = z.strictObject({
  username: usernameSchema,
  blocked: z.boolean(),
});
export const blockSavedReadSchema = blockSavedSchema.strip();

export const moderationEndpoints = [
  {
    id: "reportPlayer",
    method: "POST",
    path: "/api/v1/reports",
    auth: "owner",
    request: reportRequest,
    response: reportReceivedSchema,
    read: reportReceivedReadSchema,
    errors: [
      ...ownerErrors,
      playerMissing,
      { status: 400, code: "cannot-report-self" },
      { status: 429, code: "report-limit" },
    ],
    spec: "UGC safety §4, §7",
  },
  {
    id: "blockedPlayers",
    method: "GET",
    path: "/api/v1/me/blocks",
    auth: "owner",
    request: emptyRequest,
    response: blockListSchema,
    read: blockListReadSchema,
    errors: ownerErrors,
    spec: "UGC safety §5, §7",
  },
  {
    id: "setBlock",
    method: "PUT",
    path: "/api/v1/me/blocks/:username",
    auth: "owner",
    request: blockRequest,
    response: blockSavedSchema,
    read: blockSavedReadSchema,
    errors: [
      ...ownerErrors,
      playerMissing,
      { status: 400, code: "cannot-block-self" },
      { status: 409, code: "block-limit" },
    ],
    spec: "UGC safety §5, §7",
  },
] as const satisfies readonly ApiEndpoint[];
