import { readLeaderboardPage } from "@shaxda/db";
import { leaderboardEndpoints } from "@shaxda/shared/api";
import { route, database } from "../_http";

export const GET = route(leaderboardEndpoints[0], async (event, { query }) =>
  readLeaderboardPage(database(event), {
    asOf: Date.now(),
    after: query.cursor,
    limit: query.limit,
    progression: event.platform?.env.PROGRESSION_ENABLED === "true",
  }),
);
