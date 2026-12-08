import { z } from "zod";
import { avatarModeSchema } from "../account/avatar";
import {
  normalizeUsername,
  usernameSchema,
  validateChosenUsername,
} from "../account/username";
import {
  type ApiEndpoint,
  emptyRequest,
  epochMsSchema,
  invalidRequest,
  ownerErrors,
  pendingDeletion,
  signedOut,
  unavailable,
} from "./common";

const chosenUsername = z
  .string()
  .transform(normalizeUsername)
  .pipe(usernameSchema)
  .refine((name) => validateChosenUsername(name).ok);
export const registrationBodySchema = z.strictObject({
  username: chosenUsername,
  avatarMode: avatarModeSchema,
});
export const usernameBodySchema = z.strictObject({ username: chosenUsername });
export const avatarBodySchema = z.strictObject({
  avatarMode: avatarModeSchema,
});
export const requestDeletionBodySchema = z.strictObject({
  confirm: z.string().trim().min(1).max(254),
  acknowledge: z.literal("on"),
});
export const registrationRequest = {
  ...emptyRequest,
  body: registrationBodySchema,
};
export const usernameRequest = { ...emptyRequest, body: usernameBodySchema };
export const avatarRequest = { ...emptyRequest, body: avatarBodySchema };
export const deletionRequest = {
  ...emptyRequest,
  body: requestDeletionBodySchema,
};

export const usernameSavedSchema = z.strictObject({ username: usernameSchema });
export const usernameSavedReadSchema = usernameSavedSchema.strip();
export const avatarSavedSchema = z.strictObject({ saved: z.literal(true) });
export const avatarSavedReadSchema = avatarSavedSchema.strip();
export const deletionStatusSchema = z
  .strictObject({
    username: usernameSchema.nullable(),
    dueAt: epochMsSchema.nullable(),
    now: epochMsSchema,
    recent: z.boolean(),
  })
  .refine(({ dueAt, username }) => dueAt === null || username === null);
export const deletionStatusReadSchema = deletionStatusSchema.strip();
export const deletionRequestedSchema = z.strictObject({ dueAt: epochMsSchema });
export const deletionRequestedReadSchema = deletionRequestedSchema.strip();
export const deletionCancelledSchema = z.strictObject({
  cancelled: z.literal(true),
});
export const deletionCancelledReadSchema = deletionCancelledSchema.strip();
const deletionErrors = [invalidRequest, signedOut, unavailable] as const;
const nameErrors = [
  { status: 400, code: "reserved" },
  { status: 409, code: "taken" },
] as const;
export const accountEndpoints = [
  {
    id: "register",
    method: "POST",
    path: "/api/v1/me/registration",
    auth: "session",
    request: registrationRequest,
    response: usernameSavedSchema,
    read: usernameSavedReadSchema,
    errors: [
      ...deletionErrors,
      pendingDeletion,
      ...nameErrors,
      { status: 409, code: "alreadyComplete" },
    ],
    spec: "PRD §17.3, §25 V1.1-A",
  },
  {
    id: "changeUsername",
    method: "PATCH",
    path: "/api/v1/me/username",
    auth: "owner",
    request: usernameRequest,
    response: usernameSavedSchema,
    read: usernameSavedReadSchema,
    errors: [
      ...ownerErrors,
      ...nameErrors,
      { status: 409, code: "cooldown" },
      { status: 400, code: "unchanged" },
    ],
    spec: "PRD §17.3, §25 V1.1-A",
  },
  {
    id: "changeAvatar",
    method: "PATCH",
    path: "/api/v1/me/avatar",
    auth: "owner",
    request: avatarRequest,
    response: avatarSavedSchema,
    read: avatarSavedReadSchema,
    errors: ownerErrors,
    spec: "PRD §17.3, §25 V1.1-A",
  },
  {
    id: "deletionStatus",
    method: "GET",
    path: "/api/v1/me/deletion",
    auth: "owner",
    request: emptyRequest,
    response: deletionStatusSchema,
    read: deletionStatusReadSchema,
    errors: deletionErrors,
    spec: "A3 §3.3, §4.2",
  },
  {
    id: "requestDeletion",
    method: "POST",
    path: "/api/v1/me/deletion",
    auth: "owner",
    request: deletionRequest,
    response: deletionRequestedSchema,
    read: deletionRequestedReadSchema,
    errors: [
      ...deletionErrors,
      { status: 400, code: "confirmMismatch" },
      { status: 400, code: "acknowledgeRequired" },
      { status: 403, code: "reauth" },
      { status: 403, code: "differentAccount" },
      { status: 409, code: "requestFailed" },
    ],
    spec: "A3 §3.3, §4.1",
  },
  {
    id: "cancelDeletion",
    method: "POST",
    path: "/api/v1/me/deletion/cancel",
    auth: "owner",
    request: emptyRequest,
    response: deletionCancelledSchema,
    read: deletionCancelledReadSchema,
    errors: [...deletionErrors, { status: 409, code: "tooLateToCancel" }],
    spec: "A3 §4.4",
  },
] as const satisfies readonly ApiEndpoint[];
