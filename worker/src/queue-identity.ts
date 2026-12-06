import {
  type IdentityTicketPayload,
  ticketActionSchema,
  verifyIdentityTicket,
} from "@shaxda/shared/identity";
import { z } from "zod";

export interface QueueIdentityEnv {
  ONLINE_IDENTITY_SECRET?: string;
  ONLINE_IDENTITY_SECRET_PREVIOUS?: string;
}

// Only authenticated, queue-scoped claims from the shared verifier may enter storage.
const snapshotSchema = z.object({
  action: z.literal("queue"),
  roomCode: z.never().optional(),
  rating: z.number().gt(-10_000).lt(10_000),
  rd: z.number().positive().max(350),
});
export type QueueIdentity = Pick<
  IdentityTicketPayload,
  "userId" | "usernameSnapshot" | "avatarMode" | "imageUrl" | "jti" | "exp"
> &
  z.infer<typeof snapshotSchema>;
export type QueueVerification =
  | { ok: true; payload: QueueIdentity }
  | {
      ok: false;
      code:
        | "identityInvalid"
        | "identityExpired"
        | "identityScope"
        | "identityUnavailable";
    };

export async function verifyQueueIdentity(
  ticket: string,
  env: QueueIdentityEnv,
  now: number,
): Promise<QueueVerification> {
  const secrets = [
    env.ONLINE_IDENTITY_SECRET,
    env.ONLINE_IDENTITY_SECRET_PREVIOUS,
  ].filter((s): s is string => Boolean(s?.trim()));
  if (!secrets.length) return { ok: false, code: "identityUnavailable" };
  // An older shared package cannot authenticate the new scope. Fail closed.
  const action = ticketActionSchema.safeParse("queue");
  try {
    const result = await verifyIdentityTicket(
      ticket,
      secrets,
      { allowedActions: action.success ? [action.data] : [] },
      now,
    );
    if (!result.ok)
      return {
        ok: false,
        code:
          result.code === "expired"
            ? "identityExpired"
            : result.code === "scope"
              ? "identityScope"
              : "identityInvalid",
      };
    const snapshot = snapshotSchema.safeParse(result.payload);
    return snapshot.success
      ? {
          ok: true,
          payload: { ...result.payload, ...snapshot.data, roomCode: undefined },
        }
      : { ok: false, code: "identityInvalid" };
  } catch {
    return { ok: false, code: "identityInvalid" };
  }
}
