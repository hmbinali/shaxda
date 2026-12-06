import { z } from "zod";
import { usernameSchema } from "../account/username";
import {
  type ApiEndpoint,
  type ViewObject,
  emptyRequest,
  epochMsSchema,
  invalidRequest,
  publicProfileFields,
  signedOut,
  unavailable,
} from "./common";

export function pendingAccount(object: ViewObject) {
  return object({ status: z.literal("pendingDeletion"), dueAt: epochMsSchema });
}
function me(object: ViewObject) {
  return z.discriminatedUnion("status", [
    pendingAccount(object),
    object({
      status: z.literal("incomplete"),
      registration: object({
        imageUrl: publicProfileFields.imageUrl,
        avatarColor: publicProfileFields.avatarColor,
      }),
      suggestions: z.array(usernameSchema),
      email: z.email(),
    }),
    object({
      status: z.literal("complete"),
      settings: object({
        ...publicProfileFields,
        email: z.email(),
        joinedAt: epochMsSchema,
        nextChangeAt: epochMsSchema.nullable(),
      }),
    }),
  ]);
}
export const meSchema = me(z.strictObject);
export const meReadSchema = me(z.object);
export const meEndpoints = [
  {
    id: "me",
    method: "GET",
    path: "/api/v1/me",
    auth: "session",
    request: emptyRequest,
    response: meSchema,
    read: meReadSchema,
    errors: [invalidRequest, signedOut, unavailable],
    spec: "PRD §17.3, A3 §3.3",
  },
] as const satisfies readonly ApiEndpoint[];
