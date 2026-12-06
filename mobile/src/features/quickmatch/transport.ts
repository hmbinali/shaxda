import {
  onlineIdentityStatusSchema,
  onlineIdentityTicketRequestSchema,
  onlineIdentityTicketResponseSchema,
} from "@shaxda/shared";
import { z } from "zod";

// Structural match for L3's @/net/session until the lanes merge.
export interface AuthTokenSource {
  getToken(): Promise<string | null>;
  clear(): Promise<void>;
}

export class QueueFailure extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

export type QueueEntry =
  | { kind: "eligible"; ticket: () => Promise<string> }
  | {
      kind: "signedOut" | "incomplete" | "pending" | "disabled" | "unavailable";
    };

const errorSchema = z.object({ error: z.string() });
const errors = new Map([
  ["quick-match-disabled", "queueDisabled"],
  ["signed-out", "signedOut"],
  ["incomplete-account", "incomplete"],
  ["account-pending-deletion", "pending"],
  ["identity-unavailable", "identityUnavailable"],
]);

function origin(value: string | undefined, local: string) {
  const url = new URL(value || (__DEV__ ? local : "https://shaxda.app"));
  if (
    url.origin !== url.href.replace(/\/$/, "") ||
    (url.protocol !== "https:" && !(__DEV__ && url.protocol === "http:"))
  )
    throw new Error("invalidOrigin");
  return url.origin;
}
function webOrigin() {
  return origin(process.env.EXPO_PUBLIC_WEB_ORIGIN, "http://localhost:5173");
}

export function openQueueSocket(): WebSocket {
  const game = origin(
    process.env.EXPO_PUBLIC_GAME_ORIGIN,
    "http://localhost:8787",
  );
  // Native WebSocket accepts request headers as its third constructor argument.
  const NativeSocket: new (
    url: string,
    protocols: string[],
    options: { headers: Record<string, string> },
  ) => WebSocket = WebSocket;
  return new NativeSocket(game.replace(/^http/, "ws") + "/queue/ws", [], {
    headers: { Origin: webOrigin() },
  });
}

export async function readQueueEntry(
  source: AuthTokenSource,
  http: (url: string, init: RequestInit) => Promise<Response> = fetch,
): Promise<QueueEntry> {
  try {
    const token = await source.getToken();
    if (!token) return { kind: "signedOut" };
    const url = webOrigin() + "/api/online/identity";
    async function identity(method: "GET" | "POST") {
      if ((await source.getToken()) !== token)
        throw new QueueFailure("signedOut");
      const post = method === "POST";
      const response = await http(url, {
        method,
        credentials: "omit",
        redirect: "error",
        headers: {
          Accept: "application/json",
          Authorization: "Bearer " + token,
          ...(post ? { "Content-Type": "application/json" } : {}),
        },
        ...(post
          ? {
              body: JSON.stringify(
                onlineIdentityTicketRequestSchema.parse({ action: "queue" }),
              ),
            }
          : {}),
      });
      const body: unknown = await response.json().catch(() => null);
      if ((await source.getToken()) !== token)
        throw new QueueFailure("signedOut");
      if (!response.ok) {
        const reason = errorSchema.safeParse(body).data?.error;
        if (response.status === 401) {
          await source.clear();
          throw new QueueFailure("signedOut");
        }
        throw new QueueFailure(
          errors.get(reason ?? "") ?? "identityUnavailable",
        );
      }
      return body;
    }

    const status = onlineIdentityStatusSchema.parse(await identity("GET"));
    if (status.status !== "complete") return { kind: status.status };
    if (status.quickMatch !== true) return { kind: "disabled" };
    return {
      kind: "eligible",
      async ticket() {
        const response = onlineIdentityTicketResponseSchema.safeParse(
          await identity("POST"),
        );
        if (!response.success) throw new QueueFailure("identityInvalid");
        const { ticket, expiresAt } = response.data;
        if (expiresAt <= Date.now()) throw new QueueFailure("identityExpired");
        return ticket;
      },
    };
  } catch (error) {
    if (
      error instanceof QueueFailure &&
      (error.code === "pending" || error.code === "signedOut")
    )
      return { kind: error.code };
    return { kind: "unavailable" };
  }
}
