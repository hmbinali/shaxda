import {
  active,
  createRecordsClient,
  history,
  leaderboard,
  liveRecordsTransport,
  matchDetail,
  matchRating,
  ownerPeriodPoints,
  periodBoard,
  profile,
  standing,
  type RecordsTransport,
} from "../client";
import { fixtureTransport } from "../fixtures";

const routes = [
  history,
  matchDetail,
  matchRating,
  profile,
  leaderboard,
  standing,
  active,
  periodBoard,
  ownerPeriodPoints,
].map((endpoint) => ({
  endpoint,
  pattern: new RegExp(
    "^" + endpoint.path.replace(/:(\w+)/g, "(?<$1>[^/]+)") + "$",
  ),
}));

// Reconstruct the request from the wire URL, independently of the client's
// parsed params and query. Fixtures supply the server response at the fetch boundary.
export function fixtureFetch(serve: RecordsTransport = fixtureTransport()) {
  return async (path: string) => {
    const url = new URL(path, "https://fixtures.test");
    for (const { endpoint, pattern } of routes) {
      const match = pattern.exec(url.pathname);
      if (!match) continue;
      const params = Object.fromEntries(
        Object.entries(match.groups ?? {}).map(([key, value]) => [
          key,
          decodeURIComponent(value),
        ]),
      );
      const { status, body, headers } = await serve({
        endpoint,
        path,
        params: endpoint.request.params.parse(params),
        query: endpoint.request.query.parse(
          Object.fromEntries(url.searchParams),
        ),
      });
      const responseHeaders = new Headers(headers);
      responseHeaders.set("Content-Type", "application/json");
      return new Response(JSON.stringify(body), {
        status,
        headers: responseHeaders,
      });
    }
    throw new Error("Unexpected records URL: " + url.pathname);
  };
}

export function liveFixtureClient(serve?: RecordsTransport) {
  return createRecordsClient(liveRecordsTransport(fixtureFetch(serve)));
}
