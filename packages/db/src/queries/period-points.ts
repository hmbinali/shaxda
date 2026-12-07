import type { D1Database } from "@cloudflare/workers-types";
import { isProvisional } from "@shaxda/rating";
import { allowedGoogleAvatarUrl } from "@shaxda/shared";
import { POINTS, titleFromRating } from "@shaxda/shared/progression";
import { ratingsUpdating } from "./leaderboard";
import { ACTIVE_PUBLIC_USER, toPublicProfile } from "./public-profile";

type Period = { startMs: number; endMs: number };
type PeriodPoints = { dhibco: number; games: number };
type BoardRow = PeriodPoints & {
  user_id: string;
  username: string;
  avatar_mode: string;
  image: string | null;
  rating: number;
  rd: number;
  volatility: number;
  last_rated_at: number;
};

const totals = `coalesce(sum(CASE mp.result WHEN 'win' THEN ?3 WHEN 'draw' THEN ?4 ELSE ?5 END), 0) AS dhibco,
  count(*) AS games`;
const processed = "mr.match_id = m.id AND mr.rating_status = 'processed'";

// Aggregate the indexed period first, so each account and rating is looked up
// once per player, even when they played many games in the period.
export const periodBoardSql = `
  WITH earned AS (
    SELECT mp.user_id, ${totals}
    FROM match AS m INDEXED BY match_rated_ended_idx
    CROSS JOIN match_rating AS mr ON ${processed}
    CROSS JOIN match_player AS mp ON mp.match_id = m.id
    WHERE m.rated = 1 AND m.ended_at >= ?1 AND m.ended_at < ?2
    GROUP BY mp.user_id
  )
  SELECT earned.*, u.username, u.avatar_mode, u.image,
         p.rating, p.rd, p.volatility, p.last_rated_at
  FROM earned
  CROSS JOIN player_rating AS p ON p.user_id = earned.user_id
  CROSS JOIN user AS u ON u.id = earned.user_id
  WHERE p.excluded = 0 AND ${ACTIVE_PUBLIC_USER} AND u.deleted_at IS NULL
  ORDER BY earned.dhibco DESC, earned.games ASC, p.board_key ASC
  LIMIT 100`;

// H1 copies the match's ended_at to both seats in the same ledger batch.
export const ownerPeriodPointsSql = `
  SELECT ${totals}
  FROM match_player AS mp INDEXED BY match_player_owner_idx
  CROSS JOIN match AS m ON m.id = mp.match_id AND m.rated = 1
  CROSS JOIN match_rating AS mr ON ${processed}
  WHERE mp.user_id = ?6 AND mp.ended_at >= ?1 AND mp.ended_at < ?2`;

function periodBindings({ startMs, endMs }: Period) {
  return [startMs, endMs, POINTS.win, POINTS.draw, POINTS.loss];
}

export async function readPeriodPointsBoard(
  db: D1Database,
  period: Period & { asOf: number },
) {
  const [page, state] = await db.batch([
    db.prepare(periodBoardSql).bind(...periodBindings(period)),
    db.prepare("SELECT maintenance FROM rating_processor_state WHERE id = 1"),
  ]);
  return {
    maintenance: ratingsUpdating(state!),
    asOf: period.asOf,
    startMs: period.startMs,
    endMs: period.endMs,
    rows: (page!.results as BoardRow[]).map((row, index) => ({
      rank: index + 1,
      ...toPublicProfile(
        row.user_id,
        row.username,
        row.avatar_mode,
        allowedGoogleAvatarUrl(row.image),
      ),
      title: titleFromRating({
        rating: row.rating,
        provisional: isProvisional(row, row.last_rated_at, period.asOf),
      }),
      dhibco: row.dhibco,
      games: row.games,
    })),
  };
}

/** The session owner keeps their own points even when excluded from boards. */
export async function readOwnerPeriodPoints(
  db: D1Database,
  userId: string,
  period: Period,
): Promise<PeriodPoints> {
  const row = await db
    .prepare(ownerPeriodPointsSql)
    .bind(...periodBindings(period), userId)
    .first<PeriodPoints>();
  if (!row) throw new Error("Missing period totals.");
  return row;
}
