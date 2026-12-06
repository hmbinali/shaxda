import { pairIdSchema } from "@shaxda/shared/queue";
import {
  avatarModeSchema,
  roomCodeSchema,
  usernameSchema,
} from "@shaxda/shared";
import { z } from "zod";

const disclosure = z.number().int().positive();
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
