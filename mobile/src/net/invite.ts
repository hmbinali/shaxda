import {
  guestIdSchema,
  identityTicketSchema,
  roomCodeSchema,
  roomCreatedServerMessageSchema,
  roomOptionsSchema,
} from "@shaxda/shared";
import * as Crypto from "expo-crypto";
import * as SecureStore from "expo-secure-store";
import { z } from "zod";
import { requestTicket } from "./identity";
import { gameOrigin, siteOrigin } from "./origins";

const guestKey = "shaxda.room.guest.v1";
let guest: Promise<string> | undefined;
export function guestId(): Promise<string> {
  guest ??= (async () => {
    const saved = guestIdSchema.safeParse(
      await SecureStore.getItemAsync(guestKey),
    );
    if (saved.success) return saved.data;
    const id = Crypto.randomUUID();
    await SecureStore.setItemAsync(guestKey, id);
    return id;
  })().catch((error) => {
    guest = undefined;
    throw error;
  });
  return guest;
}

export function inviteUrl(code: string) {
  return siteOrigin() + "/online?room=" + roomCodeSchema.parse(code);
}

export type RoomSeat =
  { kind: "guest"; displayName: string } | { kind: "account" };
export type RoomInvite = {
  roomCode: string;
  guestId: string;
  seat: RoomSeat;
  creatorRequestedRated?: boolean;
};

const createSchema = z.strictObject({
  turnstileToken: z.string().min(1).max(4096).optional(),
  identityTicket: identityTicketSchema.optional(),
  options: roomOptionsSchema.optional(),
});
const createError = z.object({ code: z.string() });
export async function createInvite(
  seat: RoomSeat,
  turnstileToken?: string,
  ratedRequest = false,
) {
  const body = createSchema.parse({
    turnstileToken,
    identityTicket:
      seat.kind === "account" ? await requestTicket("create") : undefined,
    options:
      seat.kind === "account" && ratedRequest ? { ratedRequest } : undefined,
  });
  const response = await fetch(gameOrigin() + "/rooms", {
    method: "POST",
    credentials: "omit",
    redirect: "error",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const error = createError.safeParse(json);
    throw new Error(error.success ? error.data.code : "createFailed");
  }
  return roomCreatedServerMessageSchema.parse(json).roomCode;
}
