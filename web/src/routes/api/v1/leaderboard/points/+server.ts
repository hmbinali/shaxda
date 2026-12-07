import { readPeriodPointsBoard } from "@shaxda/db";
import {
  periodPointsEndpoints,
  periodBoardStateHeader,
} from "@shaxda/shared/api";
import { periodRange } from "@shaxda/shared/progression";
import { database, route } from "../../_http";

const edgeSeconds = { day: 55, week: 300, month: 900 } as const;

export const GET = route(
  periodPointsEndpoints[0],
  async (event, { query: { period } }, headers) => {
    const asOf = Date.now();
    const range = periodRange(period, asOf);
    const board = { period, ...range, asOf };
    if (event.platform?.env.PROGRESSION_ENABLED !== "true") {
      headers.set(periodBoardStateHeader, "disabled");
      return { ...board, rows: [] };
    }

    const { maintenance, rows } = await readPeriodPointsBoard(database(event), {
      ...range,
      asOf,
    });
    if (maintenance) headers.set(periodBoardStateHeader, "ratings-updating");
    if (event.locals.sessionIndependentLeaderboard === true) {
      const ttl = Math.min(
        edgeSeconds[period],
        Math.floor((range.endMs - Date.now()) / 1000),
      );
      if (ttl > 0)
        headers.set("cache-control", `public, max-age=0, s-maxage=${ttl}`);
    }
    return {
      ...board,
      rows: rows.map((row) => ({
        rank: row.rank,
        username: row.username,
        avatar: {
          mode: row.avatarMode,
          imageUrl: row.imageUrl,
          color: row.avatarColor,
          initial: row.initial,
        },
        title: row.title,
        dhibco: row.dhibco,
        games: row.games,
      })),
    };
  },
);
