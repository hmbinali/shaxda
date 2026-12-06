import { describe, it, expect } from "vitest";
import { mintIdentityTicket } from "@shaxda/shared/identity";
import { quickInitSchema } from "./queue-protocol";
import { verifyQueueIdentity } from "./queue-identity";

describe("queue wire boundary", () => {
  it("rejects duplicate owners at quick room initialization", () => {
    const pairId = "AAAAAAAAAAAAAAAAAAAAAA";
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
