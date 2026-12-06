import type { D1Database } from "@cloudflare/workers-types";
import { isProvisional } from "@shaxda/rating";
import type { PlayerRating } from "../rating/fold";

type Outcome = "win" | "loss" | "draw";
const ratingSql =
  "SELECT rating,rd,volatility,last_rated_at,rated_games,peak_rating,peak_seq FROM player_rating WHERE user_id=?";
const sharedGames = `SELECT v.match_id,v.ended_at,v.result,m.rated FROM match_player v
 CROSS JOIN match_player t ON t.match_id=v.match_id AND t.seat=CASE v.seat WHEN 'A' THEN 'B' ELSE 'A' END AND t.user_id=?2
 CROSS JOIN match m ON m.id=v.match_id WHERE v.user_id=?1 ORDER BY v.ended_at DESC,v.match_id DESC`;

export async function readHeadToHead(
  db: D1Database,
  viewer: string,
  target: string,
  asOf: number,
) {
  if (viewer === target) throw new RangeError("Distinct players required.");
  const [games, viewerRow, targetRow] = await db.batch([
    db.prepare(sharedGames).bind(viewer, target),
    db.prepare(ratingSql).bind(viewer),
    db.prepare(ratingSql).bind(target),
  ]);
  const rows = games!.results as {
    match_id: string;
    ended_at: number;
    result: Outcome;
    rated: number;
  }[];
  const counts = () => ({ games: 0, viewerWins: 0, targetWins: 0, draws: 0 });
  const rated = counts();
  const friendly = counts();
  const outcomeKey = {
    win: "viewerWins",
    loss: "targetWins",
    draw: "draws",
  } as const;
  for (const row of rows) {
    const group = row.rated ? rated : friendly;
    group.games++;
    group[outcomeKey[row.result]]++;
  }
  const last = rows[0];
  const viewerRating = viewerRow!.results[0] as PlayerRating | undefined;
  const targetRating = targetRow!.results[0] as PlayerRating | undefined;
  return {
    rated,
    friendly,
    lastMeeting: last
      ? {
          matchId: last.match_id,
          endedAt: last.ended_at,
          result: last.result,
          rated: !!last.rated,
        }
      : null,
    rating:
      viewerRating && targetRating
        ? {
            viewer: Math.round(viewerRating.rating),
            target: Math.round(targetRating.rating),
            difference:
              Math.round(viewerRating.rating) - Math.round(targetRating.rating),
            viewerProvisional: isProvisional(
              viewerRating,
              viewerRating.last_rated_at,
              asOf,
            ),
            targetProvisional: isProvisional(
              targetRating,
              targetRating.last_rated_at,
              asOf,
            ),
          }
        : { kind: "unavailable" },
  };
}

type RatingEvent = {
  match_id: string;
  ended_at: number;
  result: Outcome;
  rating_before: number;
  rating_after: number;
};
// Keep the first, last and lifetime peak, plus the extremes of 48 equal-count buckets.
function selectChartEvents(rows: RatingEvent[], peakIndex: number) {
  if (rows.length <= 99) return rows;
  const indexes = new Set([0, rows.length - 1]);
  if (peakIndex >= 0) indexes.add(peakIndex);
  for (let i = 0; i < 48; i++) {
    const start = Math.floor((i * rows.length) / 48),
      end = Math.floor(((i + 1) * rows.length) / 48);
    let low = start,
      high = start;
    for (let j = start + 1; j < end; j++) {
      if (rows[j]!.rating_after < rows[low]!.rating_after) low = j;
      if (rows[j]!.rating_after > rows[high]!.rating_after) high = j;
    }
    indexes.add(low);
    indexes.add(high);
  }
  return [...indexes].sort((a, b) => a - b).map((i) => rows[i]!);
}

export async function readRatingHistory(
  db: D1Database,
  userId: string,
  days: 7 | 30 | 90,
  asOf: number,
) {
  const windowStart = asOf - days * 86_400_000;
  const [events, record, peakMatch] = await db.batch([
    db
      .prepare(
        `SELECT mp.match_id,mp.ended_at,mp.result,r.rating_before,r.rating_after
      FROM match_player mp CROSS JOIN match_player_rating r ON r.match_id=mp.match_id AND r.seat=mp.seat
      WHERE mp.user_id=? AND mp.ended_at>=? ORDER BY mp.ended_at,mp.match_id`,
      )
      .bind(userId, windowStart),
    db.prepare(ratingSql).bind(userId),
    db
      .prepare(
        "SELECT id,ended_at FROM match WHERE seq=(SELECT peak_seq FROM player_rating WHERE user_id=?)",
      )
      .bind(userId),
  ]);
  const row = record!.results[0] as PlayerRating | undefined;
  if (!row) return { kind: "notRated" };
  const all = events!.results as RatingEvent[];
  const rows = all.filter((e) => e.ended_at <= asOf);
  const first = rows[0];
  const beforeWindow = row.rated_games > all.length;
  const peak = peakMatch!.results[0] as
    { id: string; ended_at: number } | undefined;
  let peakIndex = rows.findIndex((e) => e.match_id === peak?.id);
  const mismatch =
    !peak ||
    (peakIndex >= 0 && rows[peakIndex]!.rating_after !== row.peak_rating);
  if (mismatch) {
    console.warn("ratingHistoryPeakMismatch");
    peakIndex = -1;
  }
  let high = -Infinity,
    low = Infinity;
  for (const e of rows) {
    high = Math.max(high, e.rating_after);
    low = Math.min(low, e.rating_after);
  }
  return {
    kind: "window",
    days,
    windowStart,
    asOf,
    games: rows.length,
    high: first ? Math.round(high) : null,
    low: first ? Math.round(low) : null,
    start: first
      ? {
          rating: Math.round(first.rating_before),
          at: beforeWindow ? windowStart : first.ended_at,
          beforeWindow,
        }
      : null,
    points: selectChartEvents(rows, peakIndex).map((e) => ({
      matchId: e.match_id,
      endedAt: e.ended_at,
      result: e.result,
      before: Math.round(e.rating_before),
      after: Math.round(e.rating_after),
      change: Math.round(e.rating_after) - Math.round(e.rating_before),
      peak: peakIndex >= 0 && e === rows[peakIndex],
    })),
    peak: {
      rating: Math.round(row.peak_rating),
      endedAt: mismatch ? null : peak.ended_at,
      inWindow: peakIndex >= 0,
    },
  };
}
