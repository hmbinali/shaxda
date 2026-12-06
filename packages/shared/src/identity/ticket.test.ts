import { describe, expect, it } from "vitest";
import {
  IDENTITY_TICKET_SKEW_MS,
  IDENTITY_TICKET_TTL_MS,
  identityTicketPayloadSchema,
  mintIdentityTicket,
  verifyIdentityTicket,
} from "./ticket";

const NOW = 1_800_000_000_000;
const SECRET = "shared-test-secret-with-enough-entropy";
const BASE_PAYLOAD = {
  iss: "shaxda-web" as const,
  aud: "shaxda-rooms" as const,
  action: "join" as const,
  roomCode: "ABCDEFGH",
  userId: "user_123",
  usernameSnapshot: "ayaan_7",
  avatarMode: "google" as const,
  imageUrl: "https://lh3.googleusercontent.com/a/photo",
  jti: "abcdefghijklmnop",
};

function mutatePart(ticket: string, part: 0 | 1): string {
  const pieces = ticket.split(".");
  const value = pieces[part] ?? "";
  pieces[part] = `${value.startsWith("A") ? "B" : "A"}${value.slice(1)}`;
  return pieces.join(".");
}

async function signPayload(payload: unknown): Promise<string> {
  const encodedPayload = btoa(JSON.stringify(payload))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const rawSignature = new Uint8Array(
    await crypto.subtle.sign(
      "HMAC",
      key,
      new TextEncoder().encode(encodedPayload),
    ),
  );
  let signature = "";
  for (const byte of rawSignature) signature += String.fromCharCode(byte);
  const encodedSignature = btoa(signature)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
  return `${encodedPayload}.${encodedSignature}`;
}

describe("online identity tickets", () => {
  it("round-trips a scoped ticket", async () => {
    const ticket = await mintIdentityTicket(BASE_PAYLOAD, SECRET, NOW);
    await expect(
      verifyIdentityTicket(
        ticket,
        [SECRET],
        { allowedActions: ["join", "reconnect"], roomCode: "ABCDEFGH" },
        NOW,
      ),
    ).resolves.toMatchObject({
      ok: true,
      payload: { ...BASE_PAYLOAD, iat: NOW, exp: NOW + IDENTITY_TICKET_TTL_MS },
    });
  });

  it.each([
    ["malformed", "not-a-ticket"],
    ["malformed", `${"a".repeat(1_025)}.x`],
  ] as const)("rejects %s wire input", async (code, ticket) => {
    await expect(
      verifyIdentityTicket(ticket, [SECRET], { allowedActions: ["join"] }, NOW),
    ).resolves.toEqual({ ok: false, code });
  });

  it("rejects payload and signature tampering", async () => {
    const ticket = await mintIdentityTicket(BASE_PAYLOAD, SECRET, NOW);
    for (const tampered of [mutatePart(ticket, 0), mutatePart(ticket, 1)]) {
      await expect(
        verifyIdentityTicket(
          tampered,
          [SECRET],
          { allowedActions: ["join"], roomCode: "ABCDEFGH" },
          NOW,
        ),
      ).resolves.toEqual({ ok: false, code: "signature" });
    }
  });

  it("rejects the wrong secret and accepts the previous secret", async () => {
    const ticket = await mintIdentityTicket(BASE_PAYLOAD, SECRET, NOW);
    await expect(
      verifyIdentityTicket(
        ticket,
        ["wrong-secret"],
        { allowedActions: ["join"], roomCode: "ABCDEFGH" },
        NOW,
      ),
    ).resolves.toEqual({ ok: false, code: "signature" });
    await expect(
      verifyIdentityTicket(
        ticket,
        ["new-secret", SECRET],
        { allowedActions: ["join"], roomCode: "ABCDEFGH" },
        NOW,
      ),
    ).resolves.toMatchObject({ ok: true });
  });

  it("enforces expiry, future-issued time, and maximum lifetime", async () => {
    const expired = await mintIdentityTicket(BASE_PAYLOAD, SECRET, NOW);
    await expect(
      verifyIdentityTicket(
        expired,
        [SECRET],
        { allowedActions: ["join"], roomCode: "ABCDEFGH" },
        NOW + IDENTITY_TICKET_TTL_MS + IDENTITY_TICKET_SKEW_MS,
      ),
    ).resolves.toEqual({ ok: false, code: "expired" });

    const future = await mintIdentityTicket(
      { ...BASE_PAYLOAD, jti: "futurefuturefuture1" },
      SECRET,
      NOW + IDENTITY_TICKET_SKEW_MS + 1,
    );
    await expect(
      verifyIdentityTicket(
        future,
        [SECRET],
        { allowedActions: ["join"], roomCode: "ABCDEFGH" },
        NOW,
      ),
    ).resolves.toEqual({ ok: false, code: "expired" });

    const longPayload = identityTicketPayloadSchema.parse({
      ...BASE_PAYLOAD,
      jti: "longlonglonglong",
      iat: NOW,
      exp: NOW + IDENTITY_TICKET_TTL_MS + 1,
    });
    const long = await signPayload(longPayload);
    await expect(
      verifyIdentityTicket(
        long,
        [SECRET],
        { allowedActions: ["join"], roomCode: "ABCDEFGH" },
        NOW,
      ),
    ).resolves.toEqual({ ok: false, code: "expired" });
  });

  it("accepts both time-skew boundaries", async () => {
    const ticket = await mintIdentityTicket(BASE_PAYLOAD, SECRET, NOW);
    await expect(
      verifyIdentityTicket(
        ticket,
        [SECRET],
        { allowedActions: ["join"], roomCode: "ABCDEFGH" },
        NOW - IDENTITY_TICKET_SKEW_MS,
      ),
    ).resolves.toMatchObject({ ok: true });
    await expect(
      verifyIdentityTicket(
        ticket,
        [SECRET],
        { allowedActions: ["join"], roomCode: "ABCDEFGH" },
        NOW + IDENTITY_TICKET_TTL_MS + IDENTITY_TICKET_SKEW_MS - 1,
      ),
    ).resolves.toMatchObject({ ok: true });
  });

  it("enforces action and room scope", async () => {
    const ticket = await mintIdentityTicket(BASE_PAYLOAD, SECRET, NOW);
    for (const expected of [
      { allowedActions: ["create"] as const },
      { allowedActions: ["join"] as const, roomCode: "BCDEFGHJ" },
    ]) {
      await expect(
        verifyIdentityTicket(ticket, [SECRET], expected, NOW),
      ).resolves.toEqual({ ok: false, code: "scope" });
    }
  });

  it.each([
    [{ ...BASE_PAYLOAD, action: "create", roomCode: "ABCDEFGH" }, "payload"],
    [{ ...BASE_PAYLOAD, roomCode: undefined }, "payload"],
    [{ ...BASE_PAYLOAD, usernameSnapshot: "Ayaan" }, "payload"],
    [
      { ...BASE_PAYLOAD, imageUrl: `https://example.com/${"x".repeat(500)}` },
      "payload",
    ],
  ] as const)("rejects invalid payload %#", async (payload, code) => {
    await expect(mintIdentityTicket(payload, SECRET, NOW)).rejects.toThrow();
    expect(code).toBe("payload");
  });
});

describe("queue scope", () => {
  const queue = {
    ...BASE_PAYLOAD,
    roomCode: undefined,
    action: "queue" as const,
    rating: 1500.125,
    rd: 350,
  };
  it("fits a maximum-length snapshot and its first frame", async () => {
    const prefix = "https://a/";
    const now = Number.MAX_SAFE_INTEGER - IDENTITY_TICKET_TTL_MS;
    const ticket = await mintIdentityTicket(
      {
        ...queue,
        avatarMode: "initial",
        usernameSnapshot: "u".repeat(20),
        userId: "\u0001".repeat(64),
        jti: "a".repeat(64),
        imageUrl: prefix + "界".repeat(512 - prefix.length),
        rating: -2.2250738585072014e-308,
        rd: 2.2250738585072014e-308,
      },
      SECRET,
      now,
    );
    expect(ticket.length).toBeGreaterThan(1024);
    expect(ticket.length).toBeLessThanOrEqual(3072);
    expect(
      new TextEncoder().encode(
        JSON.stringify({
          v: 1,
          type: "joinQueue",
          identityTicket: ticket,
          disclosureV: 1,
        }),
      ).length,
    ).toBeLessThanOrEqual(4096);
    await expect(
      verifyIdentityTicket(
        ticket,
        [SECRET],
        { allowedActions: ["queue"] },
        now,
      ),
    ).resolves.toMatchObject({ ok: true, payload: { action: "queue" } });
    await expect(
      verifyIdentityTicket(
        "a".repeat(3071) + ".b",
        [SECRET],
        { allowedActions: ["queue"] },
        now,
      ),
    ).resolves.toEqual({ ok: false, code: "malformed" });
  });
  it.each([
    { imageUrl: "https://a/x\u0000y" },
    { imageUrl: "https://a/\ud800" },
    { rating: undefined },
    { rd: undefined },
    { rating: NaN },
    { rating: Infinity },
    { rating: -10000 },
    { rating: 10000 },
    { rd: 0 },
    { rd: 351 },
    { rd: NaN },
    { rd: Infinity },
    { roomCode: "ABCDEFGH" },
  ])("rejects invalid queue claims %#", async (change) => {
    await expect(
      mintIdentityTicket({ ...queue, ...change }, SECRET, NOW),
    ).rejects.toThrow();
  });
  it.each(["create", "join", "reconnect"] as const)(
    "forbids either queue claim on %s",
    async (action) => {
      for (const claim of [{ rd: 350 }, { rating: 1500 }]) {
        await expect(
          mintIdentityTicket(
            {
              ...BASE_PAYLOAD,
              action,
              roomCode: action === "create" ? undefined : BASE_PAYLOAD.roomCode,
              ...claim,
            },
            SECRET,
            NOW,
          ),
        ).rejects.toThrow();
      }
    },
  );
});
