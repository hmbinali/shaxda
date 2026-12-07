import { z } from "zod";
import { avatarModeSchema, allowedGoogleAvatarUrl } from "../account/avatar";
import { usernameSchema } from "../account/username";
import { matchIdSchema } from "../schemas";

// Build the same nested view for both ends: strict on write, strip additions on read.
export type ViewObject = typeof z.strictObject | typeof z.object;
export const emptySchema = z.strictObject({});
export const emptyRequest = {
  params: emptySchema,
  query: emptySchema,
  body: emptySchema,
};
export const matchParamsSchema = z.strictObject({ id: matchIdSchema });
export const playerParamsSchema = z.strictObject({ username: usernameSchema });
export const matchRequest = { ...emptyRequest, params: matchParamsSchema };
export const playerRequest = { ...emptyRequest, params: playerParamsSchema };

export const machineCodeSchema = z.string().regex(/^[a-z][A-Za-z0-9-]*$/);
function errorEnvelope(object: ViewObject) {
  return object({
    error: object({ code: machineCodeSchema, message: z.string().optional() }),
  });
}
export const errorEnvelopeSchema = errorEnvelope(z.strictObject);
export const errorEnvelopeReadSchema = errorEnvelope(z.object);

export const invalidRequest = { status: 400, code: "invalid-request" } as const;
export const signedOut = { status: 401, code: "signed-out" } as const;
export const pendingDeletion = {
  status: 403,
  code: "account-pending-deletion",
} as const;
export const incompleteAccount = {
  status: 409,
  code: "incomplete-account",
} as const;
export const unavailable = {
  status: 503,
  code: "service-unavailable",
} as const;
export const matchMissing = { status: 404, code: "match-not-found" } as const;
export const playerMissing = { status: 404, code: "player-not-found" } as const;
export const ownerErrors = [
  invalidRequest,
  signedOut,
  pendingDeletion,
  incompleteAccount,
  unavailable,
] as const;

export type ApiEndpoint = {
  id: string;
  method: "GET" | "POST" | "PATCH" | "PUT";
  path: `/api/v1/${string}`;
  auth: "public" | "session" | "owner";
  request: Record<"params" | "query" | "body", z.ZodObject>;
  response: z.ZodType;
  read: z.ZodType;
  errors: readonly { status: number; code: string }[];
  spec: string;
};

export const countSchema = z.int().nonnegative();
export const epochMsSchema = z.int().nonnegative();
export const outcomeSchema = z.enum(["win", "loss", "draw"]);
export const formSchema = z.array(outcomeSchema).max(5);
export const cursorSchema = z.string().min(1);
export const nextCursorSchema = cursorSchema.nullable();
export const pageLimitSchema = z
  .union([z.string().regex(/^\d+$/).transform(Number), z.int()])
  .pipe(z.int().min(1).max(50));
export const paginationQuerySchema = z.strictObject({
  cursor: cursorSchema.optional(),
  limit: pageLimitSchema.optional(),
});

export const publicProfileFields = {
  username: usernameSchema,
  avatarMode: avatarModeSchema,
  imageUrl: z
    .string()
    .refine((url) => allowedGoogleAvatarUrl(url) !== null)
    .nullable(),
  avatarColor: z.string().regex(/^#[0-9a-f]{6}$/i),
  initial: z.string().length(1),
};
export function selectedAvatar(value: {
  avatarMode: "initial" | "google";
  imageUrl: string | null;
}) {
  return value.avatarMode === "google" || value.imageUrl === null;
}
export function publicProfile(object: ViewObject) {
  return object(publicProfileFields).refine(selectedAvatar, {
    path: ["imageUrl"],
  });
}
export function participant(object: ViewObject) {
  return z.discriminatedUnion("kind", [
    object({
      kind: z.literal("member"),
      profile: publicProfile(object),
      href: z.templateLiteral(["/u/", usernameSchema]),
    }).refine(({ profile, href }) => href === `/u/${profile.username}`, {
      path: ["href"],
    }),
    object({ kind: z.literal("neutral") }),
  ]);
}
export function streak(object: ViewObject) {
  return object({ kind: outcomeSchema, length: z.int().positive() }).nullable();
}
