import { readMatchPanels } from "@shaxda/db";
import { parseStoredReplay, type MatchPayload } from "@shaxda/shared";
import { readMatchStats, type MatchStatsV1 } from "@shaxda/shared/stats";

type Stored = NonNullable<Awaited<ReturnType<typeof readMatchPanels>>>;
type Match = Pick<MatchPayload, "id" | "startingSeat" | "actionCount">;
const unavailable = { kind: "unavailable" } as const;

function comparisons(player: MatchStatsV1["players"]["A"]) {
  return {
    captures: player.capturesMade,
    jare: player.jareEvents,
    repeatedJare: player.repeatedJareEvents,
    movementTurns: player.movementTurns,
    comeback: player.comeback,
  };
}

function stats(row: Stored, id: string) {
  const result = readMatchStats({
    statsStatus: row.stats_status,
    statsV: row.stats_v,
    statsJson: row.stats_json,
  });
  if (!result.ok) {
    if (result.reason === "invalid" || result.reason === "unsupportedVersion")
      console.warn("matchStatsUnavailable", {
        matchId: id,
        reason: result.reason,
      });
    return unavailable;
  }
  return {
    kind: "ok",
    seats: {
      A: comparisons(result.stats.players.A),
      B: comparisons(result.stats.players.B),
    },
  } as const;
}

function replay(row: Stored, match: Match) {
  const versions = {
    matchId: match.id,
    rulesV: row.rules_v,
    replayV: row.replay_v,
  };
  if (row.rules_v !== 1 || row.replay_v !== 1) {
    console.warn("replayUnavailable", {
      ...versions,
      reason: "unsupportedVersion",
    });
    return unavailable;
  }
  try {
    const compact = parseStoredReplay(row.replay);
    if (
      compact.s === match.startingSeat &&
      compact.a.length === match.actionCount
    )
      return { kind: "ready", rulesV: 1, replayV: 1, replay: compact } as const;
  } catch {
    // Schema, JSON and byte-limit failures all have the same wire response.
  }
  console.warn("replayUnavailable", { ...versions, reason: "invalid" });
  return unavailable;
}

export async function matchPanels(
  db: Parameters<typeof readMatchPanels>[0],
  match: Match,
) {
  const row = await readMatchPanels(db, match.id).catch(() => null);
  if (!row) {
    console.warn("replayUnavailable", {
      matchId: match.id,
      reason: "readFailed",
    });
    return { replay: unavailable, stats: unavailable };
  }
  return { replay: replay(row, match), stats: stats(row, match.id) };
}
