import {
  type ApiEndpoint,
  errorEnvelopeReadSchema,
  historyEndpoints,
  leaderboardEndpoints,
  matchEndpoints,
  periodBoardStateHeader,
  periodPointsEndpoints,
  profileEndpoints,
  ratingEndpoints,
} from "@shaxda/shared/api";
import { z } from "zod";

export const [history] = historyEndpoints;
export const [matchDetail] = matchEndpoints;
export const [matchRating] = ratingEndpoints;
export const [profile] = profileEndpoints;
export const [leaderboard, standing, active] = leaderboardEndpoints;
export const [periodBoard, ownerPeriodPoints] = periodPointsEndpoints;

export type Match = z.output<typeof matchDetail.read>;
export type History = z.output<typeof history.read>;
export type Profile = z.output<typeof profile.read>;
export type Ranking = z.output<typeof leaderboard.read>;
export type Standing = z.output<typeof standing.read>;
export type PeriodBoard = z.output<typeof periodBoard.read>;
export type Period = PeriodBoard["period"];
type ReadEndpoint = ApiEndpoint & { method: "GET" };
export type RecordRequest = {
  endpoint: ReadEndpoint;
  path: string;
  params: Record<string, unknown>;
  query: Record<string, unknown>;
};
export type RecordsTransport = (request: RecordRequest) => Promise<{
  status: number;
  body: unknown;
  headers?: Headers;
}>;

export class RecordsError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

export function createRecordsClient(transport: RecordsTransport) {
  type Input = {
    params?: Record<string, unknown>;
    query?: Record<string, unknown>;
  };
  async function request(endpoint: ReadEndpoint, input: Input) {
    const params = endpoint.request.params.parse(input.params ?? {});
    const query = endpoint.request.query.parse(input.query ?? {});
    endpoint.request.body.parse({});
    const route = endpoint.path.replace(/:(\w+)/g, (_, key: string) =>
      encodeURIComponent(String(params[key])),
    );
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined) search.set(key, String(value));
    }
    const path = search.toString() ? route + "?" + search : route;
    const response = await transport({
      endpoint,
      path,
      params,
      query,
    });
    const { status, body } = response;
    if (status !== 200) {
      const error = errorEnvelopeReadSchema.safeParse(body);
      const known = endpoint.errors.find(
        (e) => e.status === status && e.code === error.data?.error.code,
      );
      throw new RecordsError(
        status === 401 ? "signed-out" : (known?.code ?? "service-unavailable"),
      );
    }
    return response;
  }

  async function read<R extends z.ZodType>(
    endpoint: ReadEndpoint & { read: R },
    input: Input = {},
  ): Promise<z.output<R>> {
    const { body } = await request(endpoint, input);
    const reader = endpoint.read as R;
    const parsed = reader.safeParse(body);
    if (parsed.success) return parsed.data;
    // Isolate a damaged ready replay. Revalidate the complete access-controlled
    // response (including seats and visibility) with only its viewer disabled.
    if (
      endpoint.id === matchDetail.id &&
      parsed.error.issues.every((issue) => issue.path[0] === "replay")
    ) {
      const candidate = z
        .looseObject({ replay: z.looseObject({ kind: z.literal("ready") }) })
        .safeParse(body);
      if (candidate.success)
        return reader.parse({
          ...candidate.data,
          replay: { kind: "unavailable" },
        });
    }
    throw parsed.error;
  }
  return Object.assign(read, {
    async periodBoard(period: Period) {
      const { body, headers } = await request(periodBoard, {
        query: { period },
      });
      const board = periodBoard.read.parse(body);
      if (board.period !== period)
        throw new RecordsError("service-unavailable");
      return { board, state: headers?.get(periodBoardStateHeader) };
    },
  });
}

// L4 owns the authenticated fetch (including clearing an expired bearer on 401).
// The injected fetch resolves app-relative API paths against the configured web origin.
export function liveRecordsTransport(
  fetchWeb: (path: string) => Promise<Response>,
): RecordsTransport {
  return async ({ path }) => {
    const response = await fetchWeb(path);
    return {
      status: response.status,
      headers: response.headers,
      body:
        response.status === 401
          ? await response.json().catch(() => null)
          : await response.json(),
    };
  };
}
