import { readMostActive } from "@shaxda/db";
import { leaderboardEndpoints } from "@shaxda/shared/api";
import { database, route } from "../../_http";

export const GET = route(leaderboardEndpoints[2], async (event) =>
  readMostActive(database(event), Date.now()),
);
