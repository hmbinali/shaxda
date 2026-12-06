import { ACTIVE_PUBLIC_USER } from "@shaxda/db";
import { isProvisional } from "@shaxda/rating";
import {
  dhibcoFromRecord,
  levelFromDhibco,
  titleFromRating,
} from "@shaxda/shared/progression";

export async function readPlayerRating(
  db: App.Platform["env"]["DB"],
  username: string,
  asOf: number,
  progressionEnabled: boolean,
) {
  const row = await db
    .prepare(
      `
    SELECT r.rating, r.rd, r.volatility, r.last_rated_at,
           r.rated_wins, r.rated_draws, r.rated_losses
      FROM user u LEFT JOIN player_rating r ON r.user_id = u.id
     WHERE u.username = ? AND ${ACTIVE_PUBLIC_USER}
  `,
    )
    .bind(username)
    .first<
      | { rating: null }
      | {
          rating: number;
          rd: number;
          volatility: number;
          last_rated_at: number;
          rated_wins: number;
          rated_draws: number;
          rated_losses: number;
        }
    >();
  if (!row) return null;
  if (row.rating === null) {
    return progressionEnabled
      ? { rated: false, title: titleFromRating(null), dhibco: 0, level: 1 }
      : { rated: false };
  }

  const provisional = isProvisional(row, row.last_rated_at, asOf);
  const record = {
    rated: true,
    rating: Math.round(row.rating),
    provisional,
  };
  if (!progressionEnabled) return record;

  const dhibco = dhibcoFromRecord({
    wins: row.rated_wins,
    draws: row.rated_draws,
    losses: row.rated_losses,
  });
  return {
    ...record,
    title: titleFromRating({ rating: row.rating, provisional }),
    dhibco,
    level: levelFromDhibco(dhibco).level,
  };
}
