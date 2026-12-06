import { DEFAULTS, effectiveRd, type State } from "@shaxda/rating";

export async function queueRating(
  db: App.Platform["env"]["DB"],
  userId: string,
  now: number,
) {
  const row = await db
    .prepare(
      "SELECT rating, rd, volatility, last_rated_at FROM player_rating WHERE user_id = ?1",
    )
    .bind(userId)
    .first<State & { last_rated_at: number }>();
  return row
    ? { rating: row.rating, rd: effectiveRd(row, row.last_rated_at, now) }
    : { rating: DEFAULTS.rating, rd: DEFAULTS.rd };
}
