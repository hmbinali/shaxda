import type { D1Database } from "@cloudflare/workers-types";
import { isProvisional } from "@shaxda/rating";
import {
  dhibcoFromRecord,
  levelFromDhibco,
  titleFromRating,
} from "@shaxda/shared/progression";

export async function readOwnerProgress(
  db: D1Database,
  id: string,
  asOf: number,
) {
  const row = await db
    .prepare(
      `SELECT rating, rd, volatility, last_rated_at, rated_wins, rated_losses, rated_draws
    FROM player_rating WHERE user_id = ?`,
    )
    .bind(id)
    .first<{
      rating: number;
      rd: number;
      volatility: number;
      last_rated_at: number;
      rated_wins: number;
      rated_losses: number;
      rated_draws: number;
    }>();
  const dhibco = row
    ? dhibcoFromRecord({
        wins: row.rated_wins,
        losses: row.rated_losses,
        draws: row.rated_draws,
      })
    : 0;
  const title = titleFromRating(
    row && {
      rating: row.rating,
      provisional: isProvisional(row, row.last_rated_at, asOf),
    },
  );
  return { dhibco, ...levelFromDhibco(dhibco), title };
}
