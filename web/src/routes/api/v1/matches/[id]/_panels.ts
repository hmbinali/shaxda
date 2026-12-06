import { readMatchPanels } from "@shaxda/db";
import { parseStoredReplay, type MatchPayload } from "@shaxda/shared";
import { countSchema } from "@shaxda/shared/api";
import { z } from "zod";

type Stored = NonNullable<Awaited<ReturnType<typeof readMatchPanels>>>;
type Match = Pick<MatchPayload, "id" | "startingSeat" | "actionCount">;
const unavailable = { kind: "unavailable" } as const;

// The H4 v1 storage shape (§3.2–3.3). The mobile response projects five fields.
const seat = z.strictObject({
  capturesMade: countSchema,
  capturesSuffered: countSchema,
  jareEvents: countSchema,
  repeatedJareEvents: countSchema,
  firstPlacementJare: z.boolean(),
  movementTurns: countSchema,
  turnsBeforeFirstCapture: countSchema.nullable(),
  maxPieceAdvantage: countSchema,
  blockedPlayerEvents: countSchema,
  spaceMakingTurns: countSchema,
  comeback: z.boolean(),
});
const storedStats = z.strictObject({
  v: z.literal(1),
  replayV: z.literal(1),
  players: z.strictObject({ A: seat, B: seat }),
  match: z.strictObject({
    phaseTransitions: z.array(
      z.strictObject({
        afterAction: z.int().positive(),
        from: z.enum(["placement", "initialRemoval", "movement", "capture"]),
        to: z.enum(["initialRemoval", "movement", "capture", "gameOver"]),
      }),
    ),
    longestNoCaptureRun: countSchema,
  }),
});

function comparisons(player: z.output<typeof seat>) {
  return {
    captures: player.capturesMade,
    jare: player.jareEvents,
    repeatedJare: player.repeatedJareEvents,
    movementTurns: player.movementTurns,
    comeback: player.comeback,
  };
}

function stats(row: Stored, id: string) {
  if (row.stats_status !== "ok") return unavailable;
  if (row.stats_v !== 1) {
    console.warn("matchStatsUnavailable", {
      matchId: id,
      reason: "unsupportedVersion",
    });
    return unavailable;
  }
  try {
    const parsed = storedStats.parse(JSON.parse(row.stats_json ?? "null"));
    return {
      kind: "ok",
      seats: {
        A: comparisons(parsed.players.A),
        B: comparisons(parsed.players.B),
      },
    } as const;
  } catch {
    console.warn("matchStatsUnavailable", { matchId: id, reason: "invalid" });
    return unavailable;
  }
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
