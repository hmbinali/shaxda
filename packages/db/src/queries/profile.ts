import type { D1Database } from "@cloudflare/workers-types";
import { isProvisional } from "@shaxda/rating";
import { allowedGoogleAvatarUrl, type MatchPayload } from "@shaxda/shared";
import { readMatchStats } from "@shaxda/shared/stats";
import {
  dhibcoFromRecord,
  levelFromDhibco,
  titleFromRating,
} from "@shaxda/shared/progression";
import type { PlayerRating } from "../rating/fold";
import {
  ratingCounts,
  ratingsUpdating,
  readPublicRankForUser,
} from "./leaderboard";
import { ACTIVE_PUBLIC_USER, toPublicProfile } from "./public-profile";

type Seat = MatchPayload["startingSeat"];
type Outcome = MatchPayload["players"][number]["result"];
type Summary = {
  seat: Seat;
  result: Outcome;
  duration: number;
  starting_seat: Seat;
  first_advantage_seat: Seat | null;
  end_reason: MatchPayload["endReason"];
  stats_v: number | null;
  stats_json: string | null;
  stats_status: string;
};
interface Recent {
  match_id: string;
  ended_at: number;
  result: Outcome;
  reason: string;
  username: string | null;
  avatar_mode: string | null;
  opponent_id: string;
  image: string | null;
  rating_status: "processed" | "held" | "skipped" | null;
  rating_skip_reason: string | null;
  rating_before: number | null;
  rating_after: number | null;
  corrected: number;
}
function aggregate(rows: Summary[]) {
  const totals = {
    captures: 0,
    jare: 0,
    repeatedJare: 0,
    comebackWins: 0,
    winsByStartingSeat: { started: 0, otherStarted: 0 },
    winsByFirstAdvantage: { own: 0, opponent: 0, undecided: 0 },
    drawsByType: {
      drawTermination: 0,
      bothBlocked: 0,
      forcedJareSpaceMaking: 0,
    },
  };
  let duration = 0;
  let fastestWinMs: number | null = null;
  let missingGames = 0;
  const reasons: Record<string, number> = {};
  for (const r of rows) {
    const result = readMatchStats({
      statsStatus: r.stats_status,
      statsJson: r.stats_json,
      statsV: r.stats_v,
    });
    if (!result.ok) {
      missingGames++;
      reasons[result.reason] = (reasons[result.reason] ?? 0) + 1;
      continue;
    }
    const own = result.stats.players[r.seat];
    totals.captures += own.capturesMade;
    totals.jare += own.jareEvents;
    totals.repeatedJare += own.repeatedJareEvents;
    duration += r.duration;
    if (r.result === "win") {
      totals.winsByStartingSeat[
        r.starting_seat === r.seat ? "started" : "otherStarted"
      ]++;
      totals.winsByFirstAdvantage[
        r.first_advantage_seat === null
          ? "undecided"
          : r.first_advantage_seat === r.seat
            ? "own"
            : "opponent"
      ]++;
      if (own.comeback) totals.comebackWins++;
      if (
        r.end_reason === "opponentBelowThree" ||
        r.end_reason === "opponentCapturedAll"
      )
        fastestWinMs = Math.min(fastestWinMs ?? r.duration, r.duration);
    } else if (
      r.result === "draw" &&
      (r.end_reason === "drawTermination" ||
        r.end_reason === "bothBlocked" ||
        r.end_reason === "forcedJareSpaceMaking")
    )
      totals.drawsByType[r.end_reason]++;
  }
  if (missingGames) {
    console.warn("profileStatsIncomplete", reasons);
    return { kind: "incomplete", missingGames };
  }
  return {
    kind: "complete",
    ...totals,
    fastestWinMs,
    averageDurationMs: duration / rows.length,
    capturesPerGame: Math.round((10 * totals.captures) / rows.length) / 10,
  };
}

function matchLabel(r: Recent) {
  if (r.rating_status === "processed") {
    if (r.rating_before !== null && r.rating_after !== null)
      return {
        kind: "processed",
        delta: Math.round(r.rating_after) - Math.round(r.rating_before),
      };
    console.warn("profileRatingEventMissing", { matchId: r.match_id });
    return null;
  }
  if (r.rating_status === "skipped")
    return {
      kind: r.rating_skip_reason === "invalidated" ? "removed" : "notCounted",
    };
  return { kind: r.rating_status ?? "pending" };
}
const recent = `SELECT mp.match_id,mp.ended_at,mp.result,coalesce(m.online_end_reason,m.end_reason) AS reason,
  op.user_id AS opponent_id,u.username,u.avatar_mode,u.image,mr.rating_status,mr.rating_skip_reason,
  r.rating_before,r.rating_after,(mark.match_id IS NOT NULL) AS corrected
  FROM match_player mp CROSS JOIN match m ON m.id=mp.match_id AND m.rated=1
  CROSS JOIN match_player op ON op.match_id=mp.match_id AND op.seat=CASE mp.seat WHEN 'A' THEN 'B' ELSE 'A' END
  LEFT JOIN user u ON u.id=op.user_id AND ${ACTIVE_PUBLIC_USER} AND u.deleted_at IS NULL
  LEFT JOIN match_rating mr ON mr.match_id=mp.match_id
  LEFT JOIN match_player_rating r ON r.match_id=mp.match_id AND r.seat=mp.seat
  LEFT JOIN rating_correction_mark mark ON mark.match_id=mp.match_id
  WHERE mp.user_id=? ORDER BY mp.ended_at DESC, mp.match_id DESC LIMIT 10`;
const summaries = `SELECT mp.seat,mp.result,m.ended_at-m.started_at AS duration,m.starting_seat,m.first_advantage_seat,
  m.end_reason,m.stats_v,m.stats_status,m.stats_json
  FROM match_player mp CROSS JOIN match_rating mr ON mr.match_id=mp.match_id AND mr.rating_status='processed'
  CROSS JOIN match m ON m.id=mp.match_id AND m.rated=1 WHERE mp.user_id=?`;

export async function readProfileRecord(
  db: D1Database,
  userId: string,
  asOf: number,
  progression: boolean,
) {
  const [rating, state, list, stats] = await db.batch([
    db.prepare("SELECT * FROM player_rating WHERE user_id=?").bind(userId),
    db.prepare("SELECT maintenance FROM rating_processor_state WHERE id=1"),
    db.prepare(recent).bind(userId),
    db.prepare(summaries).bind(userId),
  ]);
  const row = rating!.results[0] as PlayerRating | undefined;
  const counts = row ? ratingCounts(row) : null;
  const provisional = row ? isProvisional(row, row.last_rated_at, asOf) : false;
  const record =
    row && counts
      ? {
          kind: "rated",
          rating: Math.round(row.rating),
          peak: Math.round(row.peak_rating),
          provisional,
          rank: await readPublicRankForUser(db, userId, asOf),
          games: row.rated_games,
          ...counts,
          winRatePercent: Math.round((100 * row.rated_wins) / row.rated_games),
          bestWinStreak: row.best_win_streak,
        }
      : { kind: "notRated" };
  const dhibco = counts ? dhibcoFromRecord(counts) : 0;
  return {
    ratingsUpdating: ratingsUpdating(state!),
    record,
    matches: (list!.results as Recent[]).map((r) => ({
      matchId: r.match_id,
      href: "/match/" + r.match_id,
      endedAt: r.ended_at,
      outcome: r.result,
      reason: r.reason,
      rating: matchLabel(r),
      corrected: r.corrected === 1,
      opponent: r.username
        ? toPublicProfile(
            r.opponent_id,
            r.username,
            r.avatar_mode,
            allowedGoogleAvatarUrl(r.image),
          )
        : null,
    })),
    stats: row ? aggregate(stats!.results as Summary[]) : { kind: "none" },
    ...(progression
      ? {
          title: titleFromRating(
            row ? { rating: row.rating, provisional } : null,
          ),
          dhibco,
          level: levelFromDhibco(dhibco).level,
        }
      : {}),
  };
}
