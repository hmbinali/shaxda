import {
  endpoints,
  errorEnvelopeReadSchema,
  playerParamsSchema,
  type ApiEndpoint,
} from "@shaxda/shared/api";
import type { z } from "zod";
import { webOrigin } from "./origins";
import { getAuthTokenSource } from "./session";

export class ApiError extends Error {
  constructor(
    readonly code: string,
    readonly status: number,
  ) {
    super(code);
  }
}

const playersPath = "/api/v1/players/";

function isProfilePath(path: string) {
  return (
    path.startsWith(playersPath) &&
    playerParamsSchema.shape.username.safeParse(path.slice(playersPath.length))
      .success
  );
}

function canonicalProfileUrl(original: URL, location: string | null) {
  if (location?.trim()) {
    try {
      const target = new URL(location, original);
      if (
        target.origin === original.origin &&
        !target.username &&
        !target.password &&
        isProfilePath(target.pathname)
      ) {
        // The alias changes only the username. Keep the requested chart window.
        return original.origin + target.pathname + original.search;
      }
    } catch {
      // An unparseable Location is also an unusable alias.
    }
  }
  throw new ApiError("service-unavailable", 503);
}

// Only the identity and frozen v1 clients can select a web Worker path.
export async function webRequest(
  path: string,
  method: string,
  body: unknown,
  requireSession: boolean,
) {
  const url = new URL(path, webOrigin());
  if (
    url.origin !== webOrigin() ||
    !(
      url.pathname.startsWith("/api/v1/") ||
      url.pathname === "/api/online/identity"
    )
  )
    throw new Error("invalidPath");
  const source = getAuthTokenSource();
  const token = await source.getToken();
  if (requireSession && !token) throw new ApiError("signed-out", 401);
  const profile = method === "GET" && isProfilePath(url.pathname);
  const options: RequestInit = {
    method,
    credentials: "omit",
    redirect: profile ? "manual" : "error",
    headers: {
      Accept: "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  };
  let response = await fetch(url.toString(), options);
  if (profile && response.status === 302) {
    const canonical = canonicalProfileUrl(
      url,
      response.headers.get("Location"),
    );
    response = await fetch(canonical, options);
  }
  if (profile && response.status >= 300 && response.status < 400)
    throw new ApiError("service-unavailable", 503);
  if (response.status === 401 && token && (await source.getToken()) === token)
    await source.clear();
  return response;
}

type Endpoint = (typeof endpoints)[number];
type Input<E extends ApiEndpoint> = {
  [K in keyof E["request"]]?: z.input<E["request"][K]>;
};

type ApiResults = { [E in Endpoint as E["id"]]: z.output<E["read"]> };

export function requestApi<Id extends Endpoint["id"]>(
  id: Id,
  input?: Input<Extract<Endpoint, { id: Id }>>,
): Promise<ApiResults[Id]>;
export async function requestApi(
  id: Endpoint["id"],
  input: Partial<Record<"params" | "query" | "body", unknown>> = {},
): Promise<unknown> {
  const endpoint = endpoints.find((entry) => entry.id === id)!;
  const params: Record<string, unknown> = endpoint.request.params.parse(
    input.params ?? {},
  );
  const query = endpoint.request.query.parse(input.query ?? {});
  const body = endpoint.request.body.parse(input.body ?? {});
  const path = endpoint.path.replace(/:(\w+)/g, (_, key: string) =>
    encodeURIComponent(String(params[key])),
  );
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(query))
    if (value !== undefined) search.set(key, String(value));
  const suffix = search.toString();
  const response = await webRequest(
    path + (suffix ? "?" + suffix : ""),
    endpoint.method,
    endpoint.method === "GET" ? undefined : body,
    endpoint.auth === "owner",
  );
  const json: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const error = errorEnvelopeReadSchema.safeParse(json);
    throw new ApiError(
      error.success ? error.data.error.code : "service-unavailable",
      response.status,
    );
  }
  return endpoint.read.parse(json);
}
