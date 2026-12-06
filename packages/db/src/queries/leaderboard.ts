import type { PlayerRating } from "../rating/fold";
import type { D1Database, D1Result } from "@cloudflare/workers-types";
import { isProvisional } from "@shaxda/rating";
import { allowedGoogleAvatarUrl } from "@shaxda/shared";
import { titleFromRating } from "@shaxda/shared/progression";
import { toPublicProfile } from "./public-profile";

type Row = PlayerRating & {
  username: string;
  avatar_mode: string;
  image: string | null;
};
const listed =
  "p.excluded=0 AND p.rated_games>=10 AND p.eligible_until>?1 AND u.username IS NOT NULL AND u.deletion_requested_at IS NULL AND u.deleted_at IS NULL";
const users = "player_rating AS p CROSS JOIN user AS u ON u.id=p.user_id";
const fields = `p.user_id, p.board_key,p.rating,p.rated_games,p.rated_wins,p.rated_losses,p.rated_draws,
p.streak_kind,p.streak_len,p.form,p.rd,p.volatility,p.last_rated_at,p.excluded,p.eligible_until,u.username,u.image,u.avatar_mode`;
const order = "ORDER BY p.rating DESC,p.board_key ASC";
const behind = (r: string, k: string) =>
  `p.rating<=${r} AND (p.rating<${r} OR p.board_key>${k})`;
const ahead = (r: string, k: string, inclusive = false) =>
  `p.rating>=${r} AND (p.rating>${r} OR p.board_key${inclusive ? "<=" : "<"}${k})`;
const board = `FROM ${users} WHERE ${listed}`;
export function ratingsUpdating(result: D1Result) {
  return (result.results[0] as { maintenance: number }).maintenance === 1;
}
function countRows(result: D1Result) {
  return (result.results[0] as { n: number }).n;
}

const maintenance = "SELECT maintenance FROM rating_processor_state WHERE id=1";

export function ratingCounts(
  row: Pick<
    PlayerRating,
    | "form"
    | "rated_wins"
    | "rated_losses"
    | "rated_draws"
    | "streak_kind"
    | "streak_len"
  >,
) {
  const letters = { W: "win", L: "loss", D: "draw" } as const;
  const valid = /^[WLD]{0,5}$/.test(row.form);
  if (!valid) console.warn("invalidRatingForm");
  return {
    wins: row.rated_wins,
    losses: row.rated_losses,
    draws: row.rated_draws,
    streak:
      row.streak_len > 0
        ? { kind: row.streak_kind, length: row.streak_len }
        : null,
    form: valid
      ? [...row.form].map((letter) => letters[letter as keyof typeof letters])
      : [],
  };
}
function listing(row: Row, rank: number, progression: boolean) {
  return {
    ...toPublicProfile(
      row.user_id,
      row.username,
      row.avatar_mode,
      allowedGoogleAvatarUrl(row.image),
    ),
    rank,
    rating: Math.round(row.rating),
    ratedGames: row.rated_games,
    ...ratingCounts(row),
    ...(progression
      ? { title: titleFromRating({ rating: row.rating, provisional: false }) }
      : {}),
  };
}

type PageOptions = {
  after?: string;
  asOf: number;
  limit?: number;
  progression?: boolean;
};
export async function readLeaderboardPage(
  db: D1Database,
  { after, asOf, limit = 100, progression = false }: PageOptions,
) {
  // The route has validated the opaque cursor against the frozen tuple schema.
  const key = after
    ? (JSON.parse(atob(after.replaceAll("-", "+").replaceAll("_", "/"))) as [
        1,
        number,
        number,
      ])
    : null;
  const args = key ? [asOf, key[1], key[2]] : [asOf];
  const statements = [
    db
      .prepare(
        `SELECT ${fields} ${board} ${key ? "AND " + behind("?2", "?3") : ""} ${order} LIMIT ?`,
      )
      .bind(...args, limit + 1),
    db.prepare(maintenance),
  ];
  if (key)
    statements.push(
      db
        .prepare(`SELECT count(*) AS n ${board} AND ${ahead("?2", "?3", true)}`)
        .bind(...args),
    );
  const [page, state, offset] = await db.batch(statements);
  const rows = page!.results as Row[];
  const last = rows[limit - 1];
  const start = offset ? countRows(offset) : 0;
  return {
    asOf,
    maintenance: ratingsUpdating(state!),
    rows: rows
      .slice(0, limit)
      .map((r, i) => listing(r, start + i + 1, progression)),
    nextCursor:
      rows.length > limit && last
        ? btoa(JSON.stringify([1, last.rating, last.board_key]))
            .replaceAll("+", "-")
            .replaceAll("/", "_")
            .replace(/=+$/, "")
        : null,
  };
}

const self = `SELECT ${fields} FROM ${users} WHERE p.user_id=? AND u.username IS NOT NULL AND u.deletion_requested_at IS NULL AND u.deleted_at IS NULL`;
function isListed(row: Row | undefined, asOf: number) {
  return (
    !!row &&
    row.rated_games >= 10 &&
    row.eligible_until > asOf &&
    row.excluded === 0
  );
}
// Resolve the target's current sort key inside the batch, including across a rating rebuild.
const relative = `FROM player_rating AS s CROSS JOIN ${users}
  WHERE s.user_id=?2 AND s.excluded=0 AND s.rated_games>=10 AND s.eligible_until>?1
  AND EXISTS (SELECT 1 FROM user a WHERE a.id=s.user_id AND a.username IS NOT NULL AND a.deletion_requested_at IS NULL AND a.deleted_at IS NULL)
  AND ${listed}`;
const countAhead = `SELECT count(*) AS n ${relative} AND ${ahead("s.rating", "s.board_key")}`;
export async function readPublicRankForUser(
  db: D1Database,
  userId: string,
  asOf: number,
) {
  const row = await db.prepare(self).bind(userId).first<Row>();
  if (!isListed(row ?? undefined, asOf)) return null;
  const [current, count] = await db.batch([
    db.prepare(self).bind(userId),
    db.prepare(countAhead).bind(asOf, userId),
  ]);
  return isListed(current!.results[0] as Row | undefined, asOf)
    ? countRows(count!) + 1
    : null;
}

function unranked(row: Row | undefined, asOf: number) {
  const provisional = row ? isProvisional(row, row.last_rated_at, asOf) : false;
  const reasons = [];
  if (!row || row.rated_games < 10) reasons.push("tooFewGames");
  if (provisional) reasons.push("provisional");
  if (row && asOf >= row.last_rated_at + 90 * 86_400_000)
    reasons.push("inactive");
  if (row?.excluded) reasons.push("excluded");
  return {
    kind: "unranked",
    rating: row ? Math.round(row.rating) : null,
    provisional,
    ratedGames: row?.rated_games ?? 0,
    reasons,
  };
}

export async function readLeaderboardStanding(
  db: D1Database,
  {
    userId,
    asOf,
    progression = false,
  }: { userId: string; asOf: number; progression?: boolean },
) {
  const base = [db.prepare(self).bind(userId), db.prepare(maintenance)];
  const [initial, state] = await db.batch(base);
  const row = initial!.results[0] as Row | undefined;
  if (!isListed(row, asOf))
    return {
      asOf,
      maintenance: ratingsUpdating(state!),
      standing: unranked(row, asOf),
    };
  const relativeQuery = (sql: string) => db.prepare(sql).bind(asOf, userId);
  const [current, flag, count, above, below] = await db.batch([
    ...base,
    relativeQuery(countAhead),
    relativeQuery(
      `SELECT ${fields} ${relative} AND ${ahead("s.rating", "s.board_key")} ORDER BY p.rating ASC,p.board_key DESC LIMIT 3`,
    ),
    relativeQuery(
      `SELECT ${fields} ${relative} AND ${behind("s.rating", "s.board_key")} ${order} LIMIT 3`,
    ),
  ]);
  const fresh = current!.results[0] as Row | undefined;
  const rank = countRows(count!) + 1;
  const standing =
    fresh && isListed(fresh, asOf)
      ? {
          kind: "ranked",
          rank,
          row: listing(fresh, rank, progression),
          above: (above!.results as Row[])
            .map((r, i) => listing(r, rank - i - 1, progression))
            .reverse(),
          below: (below!.results as Row[]).map((r, i) =>
            listing(r, rank + i + 1, progression),
          ),
        }
      : unranked(fresh, asOf);
  return { asOf, maintenance: ratingsUpdating(flag!), standing };
}
