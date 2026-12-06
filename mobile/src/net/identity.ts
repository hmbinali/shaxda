import {
  onlineIdentityStatusSchema,
  onlineIdentityTicketRequestSchema,
  onlineIdentityTicketResponseSchema,
  type OnlineIdentityStatus,
} from "@shaxda/shared";
import { z } from "zod";
import { ApiError, webRequest } from "./web";

const identityError = z.object({ error: z.string() });
const path = "/api/online/identity";
export type LobbyIdentity =
  OnlineIdentityStatus | { status: "pendingDeletion" | "unavailable" };

export async function readIdentity(): Promise<LobbyIdentity> {
  try {
    const response = await webRequest(path, "GET", undefined, true);
    if (response.status === 401) return { status: "signedOut" };
    const json: unknown = await response.json();
    if (response.ok) return onlineIdentityStatusSchema.parse(json);
    const error = identityError.safeParse(json);
    if (
      response.status === 403 &&
      error.success &&
      error.data.error === "account-pending-deletion"
    )
      return { status: "pendingDeletion" };
  } catch (error) {
    // webRequest short-circuits a missing local session before any fetch.
    if (error instanceof ApiError && error.status === 401)
      return { status: "signedOut" };
  }
  return { status: "unavailable" };
}

export async function requestTicket(
  action: "create" | "join" | "reconnect",
  roomCode?: string,
): Promise<string> {
  const body = onlineIdentityTicketRequestSchema.parse({ action, roomCode });
  const response = await webRequest(path, "POST", body, true);
  const json: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const error = identityError.safeParse(json);
    throw new ApiError(
      error.success ? error.data.error : "identityUnavailable",
      response.status,
    );
  }
  const result = onlineIdentityTicketResponseSchema.safeParse(json);
  if (!result.success) throw new Error("identityUnavailable");
  if (result.data.expiresAt <= Date.now()) throw new Error("identityExpired");
  return result.data.ticket;
}
