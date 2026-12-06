import {
  type IdentityTicketPayload,
  verifyIdentityTicket,
} from "@shaxda/shared/identity";

export interface QueueIdentityEnv {
  ONLINE_IDENTITY_SECRET?: string;
  ONLINE_IDENTITY_SECRET_PREVIOUS?: string;
}

type QueueClaims = Extract<IdentityTicketPayload, { action: "queue" }>;
export type QueueIdentity = Pick<
  QueueClaims,
  | "action"
  | "userId"
  | "usernameSnapshot"
  | "avatarMode"
  | "imageUrl"
  | "jti"
  | "exp"
  | "rating"
  | "rd"
>;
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
  try {
    const result = await verifyIdentityTicket(
      ticket,
      secrets,
      { allowedActions: ["queue"] },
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
    return result.payload.action === "queue"
      ? { ok: true, payload: result.payload }
      : { ok: false, code: "identityScope" };
  } catch {
    return { ok: false, code: "identityInvalid" };
  }
}
