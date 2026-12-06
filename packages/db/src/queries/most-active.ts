import type { D1Database } from "@cloudflare/workers-types";
import { allowedGoogleAvatarUrl } from "@shaxda/shared";
import { ACTIVE_PUBLIC_USER, toPublicProfile } from "./public-profile";

export async function readMostActive(db: D1Database, asOf: number) {
  const [page, state] = await db.batch([
    db
      .prepare(
        `SELECT u.id, u.username, u.image, u.avatar_mode, count(*) AS games
      FROM match AS m CROSS JOIN match_rating AS mr ON mr.match_id = m.id
      CROSS JOIN match_player AS mp ON mp.match_id = m.id
      CROSS JOIN player_rating AS p ON p.user_id = mp.user_id
      CROSS JOIN user AS u ON u.id = p.user_id
      WHERE m.rated = 1 AND m.ended_at > ? AND m.ended_at <= ?
        AND mr.rating_status = 'processed' AND p.excluded = 0 AND ${ACTIVE_PUBLIC_USER}
      GROUP BY p.user_id ORDER BY games DESC, p.board_key LIMIT 20`,
      )
      .bind(asOf - 7 * 86_400_000, asOf),
    db.prepare("SELECT maintenance FROM rating_processor_state WHERE id = 1"),
  ]);
  const rows = page!.results as {
    id: string;
    username: string;
    image: string | null;
    avatar_mode: string;
    games: number;
  }[];
  const processor = state!.results[0] as { maintenance: number } | undefined;
  if (!processor) throw new Error("Rating processor state is missing.");
  return {
    asOf,
    maintenance: processor.maintenance === 1,
    rows: rows.map(({ id, username, image, avatar_mode, games }) => ({
      ...toPublicProfile(
        id,
        username,
        avatar_mode,
        allowedGoogleAvatarUrl(image),
      ),
      games,
    })),
  };
}
