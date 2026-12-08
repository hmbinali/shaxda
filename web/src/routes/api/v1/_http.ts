import { errorEnvelopeSchema, type ApiEndpoint } from "@shaxda/shared/api";
import { validateChosenUsername } from "@shaxda/shared";
import type { RequestEvent, RequestHandler } from "@sveltejs/kit";
import type { z } from "zod";

const headers = { "cache-control": "private, no-store" };

class ApiFailure extends Error {}
export class ProfileAlias extends Error {
  constructor(readonly location: string) {
    super("profile-alias");
  }
}

export function reject(code: string): never {
  throw new ApiFailure(code);
}

function failure(endpoint: ApiEndpoint, code: string) {
  const error = endpoint.errors.find((entry) => entry.code === code);
  return Response.json(
    errorEnvelopeSchema.parse({
      error: { code: error?.code ?? "service-unavailable" },
    }),
    {
      status: error?.status ?? 503,
      headers,
    },
  );
}

export function owner(locals: App.Locals) {
  if (
    !locals.user ||
    !locals.session ||
    locals.session.userId !== locals.user.id
  )
    reject("signed-out");
  return { user: locals.user, session: locals.session };
}

export function activeOwner(locals: App.Locals) {
  if (locals.pendingDeletion) reject("account-pending-deletion");
  const { user } = owner(locals);
  if (!user.username) reject("incomplete-account");
  return { ...user, username: user.username };
}

export function database(event: RequestEvent) {
  return event.platform?.env.DB ?? reject("service-unavailable");
}

function invalidBody(
  id: string,
  raw: unknown,
  issues: z.core.$ZodIssue[],
): never {
  if (
    issues.every((issue) => issue.path[0] === "acknowledge") &&
    id === "requestDeletion"
  )
    reject("acknowledgeRequired");
  if (
    (id === "register" || id === "changeUsername") &&
    issues.every((issue) => issue.path[0] === "username") &&
    raw &&
    typeof raw === "object" &&
    "username" in raw &&
    typeof raw.username === "string"
  ) {
    const checked = validateChosenUsername(raw.username);
    if (!checked.ok && checked.reason === "reserved") reject("reserved");
  }
  reject("invalid-request");
}

type Input<E extends ApiEndpoint> = {
  [K in keyof E["request"] & ("params" | "query" | "body")]: z.output<
    E["request"][K]
  >;
};

export function route<E extends ApiEndpoint>(
  endpoint: E,
  handle: (
    event: RequestEvent,
    input: Input<E>,
    successHeaders: Headers,
  ) => Promise<unknown>,
): RequestHandler {
  return async (event) => {
    try {
      const params = endpoint.request.params.safeParse(event.params);
      if (!params.success) {
        const malformedId = params.error.issues.some(
          (issue) => issue.path[0] === "id",
        );
        reject(malformedId ? "match-not-found" : "invalid-request");
      }

      const search = event.url.searchParams;
      const values = Object.fromEntries(search);
      if (Object.keys(values).length !== search.size) reject("invalid-request");
      const query = endpoint.request.query.safeParse(values);
      if (!query.success) reject("invalid-request");

      let raw: unknown = {};
      if (endpoint.method === "GET" && event.request.body !== null)
        reject("invalid-request");
      if (endpoint.method !== "GET") {
        const origin = event.request.headers.get("origin");
        if (
          origin !== null &&
          origin !==
            new URL(event.platform?.env.AUTH_BASE_URL ?? event.url.origin)
              .origin
        )
          reject("invalid-request");
        if (
          event.request.headers
            .get("content-type")
            ?.split(";")[0]
            ?.trim()
            .toLowerCase() !== "application/json"
        )
          reject("invalid-request");
        try {
          raw = await event.request.json();
        } catch {
          reject("invalid-request");
        }
      }
      const body = endpoint.request.body.safeParse(raw);
      if (!body.success) invalidBody(endpoint.id, raw, body.error.issues);
      const successHeaders = new Headers(headers);
      const result = await handle(
        event,
        {
          params: params.data,
          query: query.data,
          body: body.data,
        } as Input<E>,
        successHeaders,
      );
      // The hook marks these URLs only when it bypasses session resolution entirely.
      const sharePage =
        (endpoint.id === "mostActive" || endpoint.id === "leaderboard") &&
        event.locals.sessionIndependentLeaderboard === true;
      if (sharePage)
        successHeaders.set("cache-control", "public, max-age=0, s-maxage=55");
      return Response.json(endpoint.response.parse(result), {
        headers: successHeaders,
      });
    } catch (error) {
      if (endpoint.id === "profile" && error instanceof ProfileAlias)
        return new Response(null, {
          status: 302,
          headers: { ...headers, location: error.location },
        });
      return failure(
        endpoint,
        error instanceof ApiFailure ? error.message : "service-unavailable",
      );
    }
  };
}
