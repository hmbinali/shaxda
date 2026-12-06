import {
  avatarModeSchema,
  identityTicketSchema,
  roomCodeSchema,
  usernameSchema,
} from "@shaxda/shared";
import { z } from "zod";

export const pairIdSchema = z.string().regex(/^[A-Za-z0-9_-]{21}[AQgw]$/);
const version = { v: z.literal(1) };
const disclosure = z.number().int().positive();

export const queueClientMessageSchema = z.discriminatedUnion("type", [
  z.strictObject({
    ...version,
    type: z.literal("joinQueue"),
    identityTicket: identityTicketSchema,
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
export type QueueServerMessage = z.infer<typeof queueServerMessageSchema>;
export const quickReserveSchema = z.strictObject({
  roomCode: roomCodeSchema,
  quickPairId: pairIdSchema,
});
export const quickReserveResultSchema = z.discriminatedUnion("ok", [
  z.strictObject({ ok: z.literal(true) }),
  z.strictObject({
    ok: z.literal(false),
    code: z.enum(["roomCodeTaken", "capacityFull"]),
  }),
]);
export const quickSeatSchema = z.strictObject({
  userId: z.string().min(1).max(64),
  username: usernameSchema,
  avatarMode: avatarModeSchema,
  imageUrl: z.string().max(512).url().nullable(),
  disclosureV: disclosure,
});
export type QuickSeat = z.infer<typeof quickSeatSchema>;
export const quickInitSchema = z.strictObject({
  roomCode: roomCodeSchema,
  quick: z
    .strictObject({
      pairId: pairIdSchema,
      seats: z.strictObject({ A: quickSeatSchema, B: quickSeatSchema }),
    })
    .refine(
      ({ seats }) =>
        seats.A.userId !== seats.B.userId &&
        seats.A.disclosureV === seats.B.disclosureV,
    ),
});
export const quickResolveSchema = z.strictObject({ pairId: pairIdSchema });
export const quickResolveResultSchema = z.discriminatedUnion("outcome", [
  z.strictObject({ outcome: z.literal("settled") }),
  z.strictObject({ outcome: z.literal("gone") }),
  z.strictObject({
    outcome: z.literal("cancelled"),
    joined: z.strictObject({ A: z.boolean(), B: z.boolean() }),
  }),
]);
export const roomReportSchema = z.strictObject({
  pairId: pairIdSchema,
  event: z.enum(["seatsJoined", "started", "completed"]),
});
export type RoomReport = z.infer<typeof roomReportSchema>;
export const okSchema = z.strictObject({ ok: z.literal(true) });

export function internalPost(path: string, body: unknown): Request {
  return new Request("https://shaxda.internal" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}
