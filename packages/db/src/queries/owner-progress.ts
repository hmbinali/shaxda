import type { D1Database } from "@cloudflare/workers-types";
import { isProvisional } from "@shaxda/rating";
import type { PlayerRating } from "../rating/fold";
import { readEquippedCosmetics } from "./player-cosmetic";
import { ACTIVE_PUBLIC_USER } from "./public-profile";
import {
  dhibcoFromRecord,
  levelFromDhibco,
  titleFromRating,
} from "@shaxda/shared/progression";

const columns = `r.rating, r.rd, r.volatility, r.last_rated_at,
                 r.rated_wins, r.rated_losses, r.rated_draws`;
type RecordRow = Pick<
  PlayerRating,
  | "rating"
  | "rd"
  | "volatility"
  | "last_rated_at"
  | "rated_wins"
  | "rated_losses"
  | "rated_draws"
>;

function progression(row: RecordRow | null, provisional: boolean) {
  const dhibco = row
    ? dhibcoFromRecord({
        wins: row.rated_wins,
        losses: row.rated_losses,
        draws: row.rated_draws,
      })
    : 0;
  const title = titleFromRating(row && { rating: row.rating, provisional });
  return { dhibco, ...levelFromDhibco(dhibco), title };
}

export async function readOwnerProgress(
  db: D1Database,
  id: string,
  asOf: number,
) {
  const row = await db
    .prepare(`SELECT ${columns} FROM player_rating r WHERE r.user_id = ?`)
    .bind(id)
    .first<RecordRow>();
  return progression(
    row,
    row ? isProvisional(row, row.last_rated_at, asOf) : false,
  );
}

export async function readPublicPlayerRating(
  db: D1Database,
  username: string,
  asOf: number,
  progressionEnabled: boolean,
) {
  const target = await db
    .prepare(
      `SELECT u.id, ${columns}
    FROM user u LEFT JOIN player_rating r ON r.user_id = u.id
    WHERE u.username = ? AND ${ACTIVE_PUBLIC_USER} AND u.deleted_at IS NULL`,
    )
    .bind(username)
    .first<{ id: string } & (RecordRow | { rating: null })>();
  if (!target) return null;

  const row = target.rating === null ? null : target;
  const provisional = row ? isProvisional(row, row.last_rated_at, asOf) : false;
  const rating = row
    ? { rated: true, rating: Math.round(row.rating), provisional }
    : { rated: false };
  if (!progressionEnabled) return rating;

  const { level, title, dhibco } = progression(row, provisional);
  const equipped = await readEquippedCosmetics(db, target.id, level);
  return { ...rating, level, title, dhibco, equipped };
}
