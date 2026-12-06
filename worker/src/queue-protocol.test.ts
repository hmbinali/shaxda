import { describe, it, expect } from "vitest";
import { mintIdentityTicket } from "@shaxda/shared/identity";
import {
  queueClientMessageSchema,
  queueServerMessageSchema,
  quickInitSchema,
  pairIdSchema,
} from "./queue-protocol";
import { verifyQueueIdentity } from "./queue-identity";

describe("queue wire boundary", () => {
  it("accepts the dedicated frames and rejects private data, unsigned join fields and malformed pair ids", () => {
    const pairId = "AAAAAAAAAAAAAAAAAAAAAA";
    for (const body of [
      { type: "joinQueue", identityTicket: "a.b", disclosureV: 1 },
      { type: "cancelQueue" },
      { type: "ping" },
    ])
      expect(
        queueClientMessageSchema.safeParse({ v: 1, ...body }).success,
      ).toBe(true);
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
      expect(
        queueClientMessageSchema.safeParse({ v: 1, ...body }).success,
      ).toBe(false);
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
      expect(
        queueServerMessageSchema.safeParse({ v: 1, ...body }).success,
      ).toBe(true);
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
    expect(pairIdSchema.safeParse(pairId.slice(1)).success).toBe(false);
    const seat = {
      userId: "a",
      username: "player_a",
      avatarMode: "initial",
      imageUrl: null,
      disclosureV: 1,
    };
    expect(
      quickInitSchema.safeParse({
        roomCode: "ABCDEFGH",
        quick: { pairId, seats: { A: seat, B: seat } },
      }).success,
    ).toBe(false);
  });
  it("uses the shared verifier for signatures, scope, expiry and previous-key checks", async () => {
    const now = 100_000,
      old = "old-fixture",
      env = {
        ONLINE_IDENTITY_SECRET: "new-fixture",
        ONLINE_IDENTITY_SECRET_PREVIOUS: old,
      };
    for (const scope of [
      { action: "create" as const },
      { action: "join" as const, roomCode: "ABCDEFGH" },
    ]) {
      const ticket = await mintIdentityTicket(
        {
          iss: "shaxda-web",
          aud: "shaxda-rooms",
          ...scope,
          userId: "a",
          usernameSnapshot: "player_a",
          avatarMode: "initial",
          imageUrl: null,
          jti: crypto.randomUUID(),
        },
        old,
        now,
      );
      expect(await verifyQueueIdentity(ticket, env, now)).toEqual({
        ok: false,
        code: "identityScope",
      });
      expect(await verifyQueueIdentity(ticket, env, now + 95_000)).toEqual({
        ok: false,
        code: "identityExpired",
      });
      expect(await verifyQueueIdentity("a" + ticket, env, now)).toEqual({
        ok: false,
        code: "identityInvalid",
      });
      expect(await verifyQueueIdentity(ticket, {}, now)).toEqual({
        ok: false,
        code: "identityUnavailable",
      });
    }
  });
});
