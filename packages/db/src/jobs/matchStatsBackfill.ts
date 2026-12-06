import type {
  D1Database,
  D1PreparedStatement,
} from "@cloudflare/workers-types";
import {
  summarizeReplay,
  type GameAction,
  type PlayerId,
} from "@shaxda/game-engine";
import { parseStoredReplay } from "@shaxda/shared";
import {
  acquireJobLease,
  fencedJobBatch,
  JobLeaseLost,
  releaseJobLease,
  type JobLease,
} from "./lease";

export const STATS_BACKFILL_JOB = "h4.statsBackfill";
const windowSize = 100;

type PlayerStats = { capturesMade: number; firstPlacementJare: boolean };
type Stats = { v: 1; replayV: 1; players: Record<PlayerId, PlayerStats> };

// The same shared H4 derivation and serializer are passed by the cron and CLI.
interface StatsModule<T extends Stats> {
  deriveMatchStats(input: {
    replayV: 1;
    startingSeat: PlayerId;
    actions: GameAction[];
  }):
    | { ok: true; stats: T }
    | {
        ok: false;
        code:
          "unsupportedReplay" | "illegalAction" | "notFinished" | "invariant";
        actionIndex?: number;
      };
  serializeMatchStats(stats: T): string;
}

type Candidate = {
  seq: number;
  id: string;
  stats_status: "none" | "error";
  rules_v: number;
  replay_v: number;
  replay: string;
  starting_seat: PlayerId;
  action_count: number;
  winner_seat: PlayerId | null;
  end_reason: string;
  first_advantage_seat: PlayerId | null;
  first_advantage_by: string | null;
  pieces_a: number | null;
  pieces_b: number | null;
  captured_a: number | null;
  captured_b: number | null;
};
type FailureCode =
  | "unsupportedReplay"
  | "invalidReplay"
  | "illegalAction"
  | "notFinished"
  | "invariant"
  | "ledgerMismatch";
type Failure = {
  seq: number;
  id: string;
  code: FailureCode;
  actionIndex?: number;
};
type Report = (failure: Failure) => void;
type Cursor = { afterSeq: number; throughSeq: number; failures: number };

async function highWater(db: D1Database) {
  const row = await db
    .prepare("SELECT coalesce(max(seq),0) AS high FROM match")
    .first<{ high: number }>();
  if (!row) throw new Error("Match high water unavailable.");
  return row.high;
}

function derive<T extends Stats>(
  row: Candidate,
  module: StatsModule<T>,
): { json: string } | { code: FailureCode; actionIndex?: number } {
  if (row.rules_v !== 1 || row.replay_v !== 1)
    return { code: "unsupportedReplay" };
  let replay;
  try {
    replay = parseStoredReplay(row.replay);
  } catch {
    return { code: "invalidReplay" };
  }
  const summary = summarizeReplay(replay);
  if (!summary.ok)
    return { code: "illegalAction", actionIndex: summary.actionIndex };
  const { state } = summary;
  if (state.phase !== "gameOver") return { code: "notFinished" };
  const pieces = { A: 0, B: 0 };
  for (const player of Object.values(state.board)) if (player) pieces[player]++;
  if (
    replay.s !== row.starting_seat ||
    summary.actionCount !== row.action_count ||
    state.winner !== row.winner_seat ||
    state.endReason !== row.end_reason ||
    state.firstAdvantage !== row.first_advantage_seat ||
    summary.firstAdvantageBy !== row.first_advantage_by ||
    pieces.A !== row.pieces_a ||
    pieces.B !== row.pieces_b ||
    state.players.A.captured !== row.captured_a ||
    state.players.B.captured !== row.captured_b
  )
    return { code: "ledgerMismatch" };
  try {
    const result = module.deriveMatchStats({
      replayV: 1,
      startingSeat: replay.s,
      actions: summary.actions,
    });
    if (!result.ok)
      return { code: result.code, actionIndex: result.actionIndex };
    for (const key of ["A", "B"] as const) {
      const stats = result.stats.players[key];
      if (
        stats.capturesMade !== state.players[key].captured ||
        stats.firstPlacementJare !==
          (state.firstAdvantage === key &&
            summary.firstAdvantageBy === "placementJare")
      )
        return { code: "invariant" };
    }
    return { json: module.serializeMatchStats(result.stats) };
  } catch {
    return { code: "invariant" };
  }
}

async function prepareWindow<T extends Stats>(
  db: D1Database,
  module: StatsModule<T>,
  after: number,
  end: number,
  report: Report,
) {
  const { results } = await db
    .prepare(
      `SELECT m.seq,m.id,m.stats_status,m.rules_v,m.replay_v,m.replay,m.starting_seat,m.action_count,
      m.winner_seat,m.end_reason,m.first_advantage_seat,m.first_advantage_by,
      a.pieces_left AS pieces_a,a.captured AS captured_a,b.pieces_left AS pieces_b,b.captured AS captured_b
    FROM match AS m
    LEFT JOIN match_player AS a ON a.match_id=m.id AND a.seat='A'
    LEFT JOIN match_player AS b ON b.match_id=m.id AND b.seat='B'
    WHERE m.seq > ? AND m.seq <= ? AND m.stats_status IN ('none','error') ORDER BY m.seq`,
    )
    .bind(after, end)
    .all<Candidate>();
  const writes: D1PreparedStatement[] = [];
  let failed = 0;
  for (const row of results) {
    const value = derive(row, module);
    if ("code" in value) {
      failed++;
      report({ seq: row.seq, id: row.id, ...value });
      continue;
    }
    writes.push(
      db
        .prepare(
          `UPDATE match SET stats_v=1,stats_status='ok',stats_json=?
      WHERE seq=? AND stats_status=? AND replay_v=? AND replay=?`,
        )
        .bind(value.json, row.seq, row.stats_status, row.replay_v, row.replay),
    );
  }
  return { writes, failed };
}

const reportFailure: Report = (failure) =>
  console.warn("matchStatsBackfillError", failure);

export async function runStatsBackfill<T extends Stats>(
  db: D1Database,
  module: StatsModule<T>,
  options: {
    apply?: boolean;
    fromSeq?: number;
    report?: Report;
    onWindow?: (counts: {
      filled: number;
      skipped: number;
      failed: number;
      lastSeq: number;
      throughSeq: number;
    }) => void;
  } = {},
) {
  const start = options.fromSeq ?? 0;
  if (!Number.isSafeInteger(start) || start < 0)
    throw new RangeError("Invalid starting sequence.");
  const throughSeq = await highWater(db);
  const counts = {
    filled: 0,
    skipped: 0,
    failed: 0,
    lastSeq: start,
    throughSeq,
  };
  while (counts.lastSeq < throughSeq) {
    const end = Math.min(counts.lastSeq + windowSize, throughSeq);
    const { writes, failed } = await prepareWindow(
      db,
      module,
      counts.lastSeq,
      end,
      options.report ?? reportFailure,
    );
    counts.failed += failed;
    if (options.apply === true && writes.length > 0) {
      const results = await db.batch(writes);
      const filled = results.filter((r) => r.meta.changes === 1).length;
      counts.filled += filled;
      counts.skipped += writes.length - filled;
    } else {
      counts.filled += writes.length;
    }
    counts.lastSeq = end;
    options.onWindow?.({ ...counts });
  }
  return counts;
}

async function cursorFor(db: D1Database, lease: JobLease): Promise<Cursor> {
  if (lease.cursor === null)
    return { afterSeq: 0, throughSeq: await highWater(db), failures: 0 };
  const cursor = JSON.parse(lease.cursor);
  if (
    !cursor ||
    ![cursor.afterSeq, cursor.throughSeq, cursor.failures].every(
      (n) => Number.isSafeInteger(n) && n >= 0,
    ) ||
    cursor.afterSeq > cursor.throughSeq
  )
    throw new Error("Invalid stats backfill cursor.");
  return cursor;
}

// The dispatcher resumes one bounded window each minute after 00:15 UTC.
export async function runNightlyStatsBackfill<T extends Stats>(
  db: D1Database,
  module: StatsModule<T>,
  clock = Date.now,
  report: Report = reportFailure,
) {
  const lease = await acquireJobLease(db, STATS_BACKFILL_JOB, clock());
  if (!lease) return;
  try {
    const cursor = await cursorFor(db, lease);
    const end = Math.min(cursor.afterSeq + windowSize, cursor.throughSeq);
    const { writes, failed } = await prepareWindow(
      db,
      module,
      cursor.afterSeq,
      end,
      report,
    );
    const complete = end === cursor.throughSeq;
    const failures = cursor.failures + failed;
    const results = await fencedJobBatch(
      db,
      lease,
      clock(),
      writes,
      complete
        ? null
        : JSON.stringify({
            afterSeq: end,
            throughSeq: cursor.throughSeq,
            failures,
          }),
    );
    await releaseJobLease(
      db,
      lease,
      clock(),
      complete,
      failures ? "stats_backfill_invalid_rows" : null,
    );
    const filled = results.filter((r) => r.meta.changes === 1).length;
    console.info("matchStatsBackfillWindow", {
      filled,
      skipped: writes.length - filled,
      failed,
      lastSeq: end,
      throughSeq: cursor.throughSeq,
    });
  } catch (error) {
    if (error instanceof JobLeaseLost) return;
    await releaseJobLease(db, lease, clock(), false, "stats_backfill_failed");
    throw error;
  }
}
