import { expect, it } from "vitest";
import {
  pairIdSchema,
  queueClientMessageSchema,
  queueServerMessageSchema,
  queueServerMessageReadSchema,
} from "./queue";
it("accepts the dedicated frames and rejects private data, unsigned join fields and malformed pair ids", () => {
  const pairId = "AAAAAAAAAAAAAAAAAAAAAA";
  for (const body of [
    { type: "joinQueue", identityTicket: "a.b", disclosureV: 1 },
    { type: "cancelQueue" },
    { type: "ping" },
  ])
    expect(queueClientMessageSchema.safeParse({ v: 1, ...body }).success).toBe(
      true,
    );
  for (const body of [
    {
      type: "joinQueue",
      userId: "private",
      identityTicket: "a.b",
      disclosureV: 1,
    },
    { type: "joinRoom" },
    { type: "cancelQueue", rating: 1500 },
  ])
    expect(queueClientMessageSchema.safeParse({ v: 1, ...body }).success).toBe(
      false,
    );
  for (const body of [
    { type: "queueStatus", state: "waiting", joinedAt: 0 },
    {
      type: "queueStatus",
      state: "waiting",
      joinedAt: 0,
      notice: "handoffFailed",
    },
    ...["handoff", "settled", "cancelled"].map((state) => ({
      type: "queueStatus",
      state,
    })),
    { type: "matched", pairId, roomCode: "ABCDEFGH" },
    { type: "queueError", code: "futureError" },
    { type: "pong" },
  ])
    expect(queueServerMessageSchema.safeParse({ v: 1, ...body }).success).toBe(
      true,
    );
  expect(
    queueServerMessageSchema.safeParse({
      v: 1,
      type: "matched",
      pairId,
      roomCode: "ABCDEFGH",
      userId: "private",
    }).success,
  ).toBe(false);
  expect(
    queueServerMessageSchema.safeParse({
      v: 1,
      type: "queueStatus",
      state: "waiting",
    }).success,
  ).toBe(false);
  expect(
    queueClientMessageSchema.safeParse({
      v: 1,
      type: "joinQueue",
      identityTicket: "a".repeat(3070) + ".b",
      disclosureV: 1,
    }).success,
  ).toBe(true);
  expect(
    queueClientMessageSchema.safeParse({
      v: 1,
      type: "joinQueue",
      identityTicket: "a".repeat(3071) + ".b",
      disclosureV: 1,
    }).success,
  ).toBe(false);
  expect(
    queueServerMessageReadSchema.parse({ v: 1, type: "pong", future: true }),
  ).toEqual({ v: 1, type: "pong" });
  expect(pairIdSchema.safeParse(pairId.slice(1)).success).toBe(false);
});
