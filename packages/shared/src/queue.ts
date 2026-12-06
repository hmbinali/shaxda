import { z } from "zod";
import { queueTicketSchema, roomCodeSchema } from "./schemas";

export const MAX_QUEUE_FRAME_BYTES = 4096;
export const pairIdSchema = z.string().regex(/^[A-Za-z0-9_-]{21}[AQgw]$/);
const version = { v: z.literal(1) };

export const queueClientMessageSchema = z.discriminatedUnion("type", [
  z.strictObject({
    ...version,
    type: z.literal("joinQueue"),
    identityTicket: queueTicketSchema,
    disclosureV: z.number(),
  }),
  z.strictObject({ ...version, type: z.literal("cancelQueue") }),
  z.strictObject({ ...version, type: z.literal("ping") }),
]);
export const queueServerMessageSchema = z.union([
  z.strictObject({
    ...version,
    type: z.literal("queueStatus"),
    state: z.literal("waiting"),
    joinedAt: z.number().int().nonnegative(),
    notice: z.enum(["opponentNoShow", "handoffFailed"]).optional(),
  }),
  z.strictObject({
    ...version,
    type: z.literal("queueStatus"),
    state: z.enum(["handoff", "settled", "cancelled"]),
  }),
  z.strictObject({
    ...version,
    type: z.literal("matched"),
    roomCode: roomCodeSchema,
    pairId: pairIdSchema,
  }),
  z.strictObject({
    ...version,
    type: z.literal("queueError"),
    code: z.string().min(1).max(64),
  }),
  z.strictObject({ ...version, type: z.literal("pong") }),
]);
// Cached clients accept optional fields added to a known server frame.
export const queueServerMessageReadSchema = z.union(
  queueServerMessageSchema.options.map((frame) => frame.strip()),
);
export type QueueServerMessage = z.infer<typeof queueServerMessageSchema>;
export type QueueClientMessage = z.infer<typeof queueClientMessageSchema>;
