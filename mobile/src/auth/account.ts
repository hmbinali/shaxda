import {
  endpoints,
  type ApiEndpoint,
  type meReadSchema,
} from "@shaxda/shared/api";
import {
  onlineIdentityTicketRequestSchema,
  onlineIdentityTicketResponseSchema,
} from "@shaxda/shared";
import type { z } from "zod";
import { AccountError, ownerRequest, restoreSession } from "./session";

type Operations = Extract<
  (typeof endpoints)[number],
  {
    id:
      | "me"
      | "register"
      | "changeUsername"
      | "changeAvatar"
      | "progress"
      | "deletionStatus"
      | "requestDeletion"
      | "cancelDeletion";
  }
>;
type Operation<K> = Extract<Operations, { id: K }>;

type Body<K> = z.input<Operation<K>["request"]["body"]>;
export async function accountRequest<K extends Operations["id"]>(
  id: K,
  ...args: Record<never, never> extends Body<K>
    ? [body?: Body<K>]
    : [body: Body<K>]
): Promise<z.output<Operation<K>["read"]>> {
  const route: ApiEndpoint = endpoints.find((endpoint) => endpoint.id === id)!;
  const data = route.request.body.parse(args[0] ?? {});
  const response = await ownerRequest(
    route.path,
    route.method,
    route.method === "GET" ? undefined : data,
  );
  return route.read.parse(await response.json()) as z.output<
    Operation<K>["read"]
  >;
}

export type AccountState =
  z.infer<typeof meReadSchema> | { status: "signedOut" };
export async function readAccount(): Promise<AccountState> {
  try {
    return (await restoreSession())
      ? await accountRequest("me")
      : { status: "signedOut" };
  } catch (error) {
    if (error instanceof AccountError && error.code === "signed-out")
      return { status: "signedOut" };
    throw error;
  }
}

// The room transport receives only this scoped credential.
export async function requestIdentityTicket(
  input: z.input<typeof onlineIdentityTicketRequestSchema>,
) {
  const body = onlineIdentityTicketRequestSchema.parse(input);
  const response = await ownerRequest("/api/online/identity", "POST", body);
  return onlineIdentityTicketResponseSchema.parse(await response.json());
}
