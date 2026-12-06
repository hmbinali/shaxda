import { readHistoryPage, readHistorySummary } from "@shaxda/db";
import { encodeHistoryCursor, parseHistoryCursor } from "@shaxda/shared";
import { historyEndpoints } from "@shaxda/shared/api";
import { participant } from "../_participant";
import { activeOwner, database, route } from "../_http";

export const GET = route(historyEndpoints[0], async (event, { query }) => {
  const { id: userId } = activeOwner(event.locals);
  const db = database(event);
  const { filter, limit } = query;
  const cursor = parseHistoryCursor(query.cursor ?? null);
  const [page, summary] = await Promise.all([
    readHistoryPage(db, { userId, filter, cursor, limit }),
    cursor === null ? readHistorySummary(db, userId) : null,
  ]);
  return {
    filter,
    rows: page.rows.map(({ opponent, ...row }) => ({
      ...row,
      opponent: participant(opponent),
    })),
    summary,
    nextCursor: page.nextCursor ? encodeHistoryCursor(page.nextCursor) : null,
  };
});
