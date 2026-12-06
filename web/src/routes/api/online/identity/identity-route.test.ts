import { verifyIdentityTicket } from "@shaxda/shared/identity";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "./+server";

const SECRET = "route-test-online-identity-secret";
const NOW = 1_800_000_000_000;

beforeEach(() => {
  vi.spyOn(Date, "now").mockReturnValue(NOW);
});

describe("/api/online/identity", () => {
  it.each([
    [null, { status: "signedOut" }],
    [user({ username: null }), { status: "incomplete" }],
  ])("returns the non-complete status", async (currentUser, expected) => {
    const response = await GET({
      locals: { user: currentUser },
    } as Parameters<typeof GET>[0]);
    expect(response.headers.get("cache-control")).toBe("no-store");
    await expect(response.json()).resolves.toEqual({
      ...expected,
      quickMatch: false,
    });
  });

  it("returns only the public account identity", async () => {
    const response = await GET({
      locals: {
        user: user({
          username: "ayaan_7",
          avatarMode: "google",
          image: "https://lh3.googleusercontent.com/a/photo",
        }),
      },
    } as Parameters<typeof GET>[0]);
    const body = await response.json();
    expect(body).toMatchObject({
      status: "complete",
      account: {
        username: "ayaan_7",
        avatar: { mode: "google", initial: "A" },
      },
    });
    expect(JSON.stringify(body)).not.toContain("user-id");
    expect(JSON.stringify(body)).not.toContain("private@example.test");
  });

  it("mints a verifiable scoped ticket", async () => {
    const response = await post({ action: "join", roomCode: "ABCDEFGH" });
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const body = (await response.json()) as {
      ticket: string;
      expiresAt: number;
    };
    expect(body.expiresAt).toBe(NOW + 90_000);
    await expect(
      verifyIdentityTicket(
        body.ticket,
        [SECRET],
        { allowedActions: ["join"], roomCode: "ABCDEFGH" },
        NOW,
      ),
    ).resolves.toMatchObject({
      ok: true,
      payload: {
        userId: "user-id",
        usernameSnapshot: "ayaan_7",
        imageUrl: "https://lh3.googleusercontent.com/a/photo",
      },
    });
  });

  it("drops an unusable Google image without blocking minting", async () => {
    const response = await post(
      { action: "create" },
      user({ image: `https://lh3.googleusercontent.com/${"x".repeat(520)}` }),
    );
    const body = (await response.json()) as { ticket: string };
    await expect(
      verifyIdentityTicket(
        body.ticket,
        [SECRET],
        { allowedActions: ["create"] },
        NOW,
      ),
    ).resolves.toMatchObject({ ok: true, payload: { imageUrl: null } });
  });

  it.each([
    [null, 401],
    [user({ username: null }), 409],
  ])("rejects an unusable session", async (currentUser, status) => {
    expect((await post({ action: "create" }, currentUser)).status).toBe(status);
  });

  it("returns 503 when the ticket secret is missing", async () => {
    expect(
      (await post({ action: "create" }, user(), "http://localhost:5173", null))
        .status,
    ).toBe(503);
  });

  it("rejects cross-origin and non-JSON POST requests", async () => {
    expect(
      (await post({ action: "create" }, user(), "https://evil.test")).status,
    ).toBe(403);
    const response = await POST({
      locals: { user: user() },
      platform: { env: environment(SECRET) },
      request: new Request("http://localhost:5173/api/online/identity", {
        method: "POST",
        headers: { origin: "http://localhost:5173" },
        body: "action=create",
      }),
    } as Parameters<typeof POST>[0]);
    expect(response.status).toBe(415);
  });
});

async function post(
  body: unknown,
  currentUser: App.Locals["user"] = user(),
  origin = "http://localhost:5173",
  secret: string | null = SECRET,
  vars: Record<string, unknown> = {},
  pending = false,
): Promise<Response> {
  return await POST({
    locals: {
      user: currentUser,
      pendingDeletion: pending ? { dueAt: NOW } : undefined,
    },
    platform: { env: environment(secret, vars) },
    request: new Request("http://localhost:5173/api/online/identity", {
      method: "POST",
      headers: { "content-type": "application/json", origin },
      body: JSON.stringify(body),
    }),
  } as Parameters<typeof POST>[0]);
}

function environment(
  secret: string | null,
  vars: Record<string, unknown> = {},
): App.Platform["env"] {
  return {
    ...vars,
    AUTH_BASE_URL: "http://localhost:5173",
    ...(secret === null ? {} : { ONLINE_IDENTITY_SECRET: secret }),
  } as App.Platform["env"];
}

function user(
  overrides: Partial<NonNullable<App.Locals["user"]>> = {},
): NonNullable<App.Locals["user"]> {
  return {
    id: "user-id",
    name: "Private Google Name",
    email: "private@example.test",
    emailVerified: true,
    image: "https://lh3.googleusercontent.com/a/photo",
    username: "ayaan_7",
    avatarMode: "google",
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    updatedAt: new Date("2026-01-01T00:00:00.000Z"),
    ...overrides,
  };
}

describe("K1 identity", () => {
  it.each(["true", "false", undefined])(
    "reports the web switch %s to a complete session",
    async (flag) => {
      const result = await GET({
        locals: { user: user() },
        platform: {
          env: environment(SECRET, { QUICK_MATCH_ENABLED: flag }),
        },
      } as Parameters<typeof GET>[0]);
      expect(result.headers.get("cache-control")).toBe("no-store");
      await expect(result.json()).resolves.toMatchObject({
        status: "complete",
        quickMatch: flag === "true",
      });
    },
  );

  it.each([
    null,
    {
      rating: 1675.123,
      rd: 90,
      volatility: 0.06,
      last_rated_at: NOW - 86400000,
    },
  ])(
    "signs the owner's full precision rating and effective RD",
    async (row) => {
      const first = vi.fn(async () => row);
      const bind = vi.fn(() => ({ first }));
      const prepare = vi.fn(() => ({ bind }));
      const result = await post(
        { action: "queue" },
        user(),
        undefined,
        SECRET,
        { QUICK_MATCH_ENABLED: "true", DB: { prepare } },
      );
      expect(result.status).toBe(200);
      expect(result.headers.get("cache-control")).toBe("no-store");
      expect(prepare).toHaveBeenCalledExactlyOnceWith(
        expect.stringMatching(/FROM player_rating WHERE user_id = \?1$/),
      );
      expect(bind).toHaveBeenCalledExactlyOnceWith("user-id");
      const { ticket } = (await result.json()) as { ticket: string };
      const verified = await verifyIdentityTicket(
        ticket,
        [SECRET],
        { allowedActions: ["queue"] },
        NOW,
      );
      if (!verified.ok || verified.payload.action !== "queue")
        throw Error("expected a queue ticket");
      expect(verified.payload.rating).toBe(row?.rating ?? 1500);
      if (row) expect(verified.payload.rd).toBeGreaterThan(row.rd);
      else expect(verified.payload.rd).toBe(350);
    },
  );

  it("hands a maximum-length queue display snapshot to a legacy room join", async () => {
    const image = "https://lh3.googleusercontent.com/".padEnd(512, "a");
    const owner = user({ id: "u".repeat(64), username: "p".repeat(20), image });
    const queue = await post({ action: "queue" }, owner, undefined, SECRET, {
      QUICK_MATCH_ENABLED: "true",
      DB: { prepare: () => ({ bind: () => ({ first: async () => null }) }) },
    });
    const join = await post({ action: "join", roomCode: "ABCDEFGH" }, owner);
    for (const [response, action, wantImage] of [
      [queue, "queue", image],
      [join, "join", null],
    ] as const) {
      expect(response.status).toBe(200);
      const { ticket } = (await response.json()) as { ticket: string };
      const scope =
        action === "join"
          ? { allowedActions: [action], roomCode: "ABCDEFGH" }
          : { allowedActions: [action] };
      await expect(
        verifyIdentityTicket(ticket, [SECRET], scope, NOW),
      ).resolves.toMatchObject({
        ok: true,
        payload: {
          userId: owner.id,
          avatarMode: "google",
          imageUrl: wantImage,
        },
      });
    }
  });
  it("refuses ineligible requests before accessing ratings", async () => {
    const prepare = vi.fn();
    const vars = { QUICK_MATCH_ENABLED: "true", DB: { prepare } };
    for (const [response, status, code] of [
      [
        await post({ action: "queue" }, null, undefined, SECRET, vars),
        401,
        "signed-out",
      ],
      [
        await post(
          { action: "queue" },
          user({ username: null }),
          undefined,
          SECRET,
          vars,
        ),
        409,
        "incomplete-account",
      ],
      [
        await post({ action: "queue" }, user(), undefined, SECRET, vars, true),
        403,
        "account-pending-deletion",
      ],
      [
        await post(
          { action: "queue" },
          user(),
          "https://other.test",
          SECRET,
          vars,
        ),
        403,
        "cross-origin-request",
      ],
      [await post({ action: "queue" }), 403, "quick-match-disabled"],
      [
        await post(
          { action: "queue", rating: 1500, userId: "other" },
          user(),
          undefined,
          SECRET,
          vars,
        ),
        400,
        "invalid-request",
      ],
      [
        await post(
          { action: "queue", roomCode: "ABCDEFGH" },
          user(),
          undefined,
          SECRET,
          vars,
        ),
        400,
        "invalid-request",
      ],
    ] as const) {
      expect(response.status).toBe(status);
      expect(response.headers.get("cache-control")).toBe("no-store");
      await expect(response.json()).resolves.toEqual({ error: code });
    }
    expect(prepare).not.toHaveBeenCalled();
  });
  it("fails closed on a rating read failure", async () => {
    const result = await post({ action: "queue" }, user(), undefined, SECRET, {
      QUICK_MATCH_ENABLED: "true",
      DB: {
        prepare() {
          throw Error("storage unavailable");
        },
      },
    });
    expect(result.status).toBe(503);
    expect(result.headers.get("cache-control")).toBe("no-store");
  });
});
