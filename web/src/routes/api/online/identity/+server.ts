import {
  allowedGoogleAvatarUrl,
  avatarColorForUserId,
  avatarInitial,
  avatarModeSchema,
  onlineIdentityStatusSchema,
  onlineIdentityTicketRequestSchema,
  onlineIdentityTicketResponseSchema,
} from "@shaxda/shared";
import {
  IDENTITY_TICKET_TTL_MS,
  mintIdentityTicket,
  type IdentityTicketMintPayload,
} from "@shaxda/shared/identity";
import { queueRating } from "$lib/server/online/queue-rating";
import { z } from "zod";
import { canonicalAuthOrigin } from "$lib/server/auth/options";
import type { RequestHandler } from "./$types";

export const prerender = false;

function queueEnabled(
  env?: App.Platform["env"] & { QUICK_MATCH_ENABLED?: string },
) {
  return env?.QUICK_MATCH_ENABLED === "true";
}

export const GET: RequestHandler = ({ locals, platform }) => {
  if (locals.pendingDeletion) return failure("account-pending-deletion", 403);
  const quickMatch = queueEnabled(platform?.env);
  if (locals.user === null) {
    return json(
      onlineIdentityStatusSchema.parse({ status: "signedOut", quickMatch }),
    );
  }

  const username = locals.user.username;
  if (username === null || username === undefined) {
    return json(
      onlineIdentityStatusSchema.parse({ status: "incomplete", quickMatch }),
    );
  }

  const { avatarMode, imageUrl } = avatarSnapshot(locals.user);
  return json(
    onlineIdentityStatusSchema.parse({
      status: "complete",
      quickMatch,
      account: {
        username,
        avatar: {
          mode: avatarMode,
          imageUrl,
          color: avatarColorForUserId(locals.user.id),
          initial: avatarInitial(username),
        },
      },
    }),
  );
};

export const POST: RequestHandler = async ({ locals, platform, request }) => {
  if (platform?.env === undefined) {
    return failure("identity-unavailable", 503);
  }

  const origin = request.headers.get("origin");
  if (
    origin !== null &&
    origin !== canonicalAuthOrigin(platform.env.AUTH_BASE_URL)
  ) {
    return failure("cross-origin-request", 403);
  }

  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return failure("invalid-content-type", 415);
  }

  if (locals.pendingDeletion) return failure("account-pending-deletion", 403);
  if (locals.user === null) {
    return failure("signed-out", 401);
  }
  const username = locals.user.username;
  if (username === null || username === undefined) {
    return failure("incomplete-account", 409);
  }

  const body = onlineIdentityTicketRequestSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!body.success) {
    return failure("invalid-request", 400);
  }

  if (body.data.action === "queue" && !queueEnabled(platform.env))
    return failure("quick-match-disabled", 403);
  const secret = platform.env.ONLINE_IDENTITY_SECRET?.trim();
  if (!secret) {
    return failure("identity-unavailable", 503);
  }

  const now = Date.now();
  let snapshot: { rating: number; rd: number } | undefined;
  if (body.data.action === "queue") {
    try {
      snapshot = await queueRating(platform.env.DB, locals.user.id, now);
    } catch {
      return failure("identity-unavailable", 503);
    }
  }
  const { avatarMode, imageUrl } = avatarSnapshot(locals.user);
  const ticket = await mintDisplayTicket(
    {
      iss: "shaxda-web",
      aud: "shaxda-rooms",
      action: body.data.action,
      ...snapshot,
      ...(body.data.roomCode === undefined
        ? {}
        : { roomCode: body.data.roomCode }),
      userId: locals.user.id,
      usernameSnapshot: username,
      avatarMode,
      imageUrl,
      jti: randomJti(),
    },
    secret,
    now,
  ).catch(() => null);
  if (!ticket) return failure("identity-unavailable", 503);

  return json(
    onlineIdentityTicketResponseSchema.parse({
      ticket,
      expiresAt: now + IDENTITY_TICKET_TTL_MS,
    }),
  );
};

function avatarSnapshot(user: NonNullable<App.Locals["user"]>) {
  const avatarMode = avatarModeSchema.catch("initial").parse(user.avatarMode);
  const url =
    avatarMode === "google" ? allowedGoogleAvatarUrl(user.image) : null;
  return { avatarMode, imageUrl: url && url.length <= 512 ? url : null };
}

async function mintDisplayTicket(
  payload: IdentityTicketMintPayload,
  secret: string,
  now: number,
) {
  try {
    return await mintIdentityTicket(payload, secret, now);
  } catch (error) {
    // A long optional photo can fit a queue ticket but exceed the legacy room
    // wire limit. Keep the signed owner, username, avatar mode and room scope.
    if (
      payload.action !== "queue" &&
      payload.imageUrl &&
      error instanceof z.ZodError &&
      error.issues.some(
        (issue) => issue.code === "too_big" && issue.path.length === 0,
      )
    ) {
      return mintIdentityTicket({ ...payload, imageUrl: null }, secret, now);
    }
    throw error;
  }
}

function randomJti(): string {
  const bytes = new Uint8Array(18);
  crypto.getRandomValues(bytes);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

const errorBody = z.object({ error: z.string() });
function failure(error: string, status: number): Response {
  return json(errorBody.parse({ error }), { status });
}

function json(data: unknown, init: ResponseInit = {}): Response {
  const headers = new Headers(init.headers);
  headers.set("Cache-Control", "no-store");
  return Response.json(data, { ...init, headers });
}
