import {
  applyAction,
  completedJareLines,
  createInitialState,
  DRAW_TURN_LIMIT,
  formsNewJare,
  hasLegalMoves,
  type GameAction,
  type GameState,
  type PlayerId,
  type JareLine,
} from "@shaxda/game-engine";
import { z } from "zod";

export const STATS_V = 1;
const count = z.int().nonnegative();
const seat = z.strictObject({
  capturesMade: count,
  capturesSuffered: count,
  jareEvents: count,
  repeatedJareEvents: count,
  firstPlacementJare: z.boolean(),
  movementTurns: count,
  turnsBeforeFirstCapture: count.nullable(),
  maxPieceAdvantage: count,
  blockedPlayerEvents: count,
  spaceMakingTurns: count,
  comeback: z.boolean(),
});
export const matchStatsV1Schema = z.strictObject({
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
    longestNoCaptureRun: count.max(DRAW_TURN_LIMIT),
  }),
});

export type MatchStatsV1 = z.output<typeof matchStatsV1Schema>;
type SeatStats = MatchStatsV1["players"]["A"];
function emptySeat(): SeatStats {
  return {
    capturesMade: 0,
    capturesSuffered: 0,
    jareEvents: 0,
    repeatedJareEvents: 0,
    firstPlacementJare: false,
    movementTurns: 0,
    turnsBeforeFirstCapture: null,
    maxPieceAdvantage: 0,
    blockedPlayerEvents: 0,
    spaceMakingTurns: 0,
    comeback: false,
  };
}

function blockedSeat(state: GameState) {
  if (
    (state.phase === "movement" &&
      !hasLegalMoves(state, state.currentPlayer)) ||
    state.endReason === "bothBlocked" ||
    state.endReason === "forcedJareSpaceMaking"
  )
    return state.currentPlayer;
  return null;
}

type Derivation =
  | { ok: true; stats: MatchStatsV1 }
  | {
      ok: false;
      code: "unsupportedReplay" | "illegalAction" | "notFinished" | "invariant";
      actionIndex?: number;
    };

export function deriveMatchStats(input: {
  replayV: number;
  startingSeat: PlayerId;
  actions: readonly GameAction[];
}): Derivation {
  if (input.replayV !== 1) return { ok: false, code: "unsupportedReplay" };
  let state = createInitialState(input.startingSeat);
  const players = { A: emptySeat(), B: emptySeat() };
  const match: MatchStatsV1["match"] = {
    phaseTransitions: [],
    longestNoCaptureRun: 0,
  };
  const completed = { A: new Set<JareLine>(), B: new Set<JareLine>() };
  let blocked: PlayerId | null = null;
  for (const [index, action] of input.actions.entries()) {
    const result = applyAction(state, action);
    if (!result.ok)
      return { ok: false, code: "illegalAction", actionIndex: index };
    const next = result.state;
    const seat = action.player;
    const other = seat === "A" ? "B" : "A";
    const own = players[seat];
    if (action.type === "place" || action.type === "move") {
      const dest = action.type === "place" ? action.point : action.to;
      if (formsNewJare(state.board, next.board, dest, seat)) {
        own.jareEvents++;
        const lines = completedJareLines(next.board, dest, seat);
        if (
          action.type === "move" &&
          lines.some((line) => completed[seat].has(line))
        )
          own.repeatedJareEvents++;
        if (action.type === "place" && state.firstAdvantage === null)
          own.firstPlacementJare = true;
        for (const line of lines) completed[seat].add(line);
      }
    }
    if (action.type === "move") {
      own.movementTurns++;
      if (blocked === other) own.spaceMakingTurns++;
    }
    if (action.type === "capture") {
      if (!own.capturesMade)
        own.turnsBeforeFirstCapture = own.movementTurns - 1;
      own.capturesMade++;
      players[other].capturesSuffered++;
      // Both seats enter movement with 11 pieces. Only captures change that balance.
      own.maxPieceAdvantage = Math.max(
        own.maxPieceAdvantage,
        own.capturesMade - own.capturesSuffered,
      );
    }
    const nextBlocked = blockedSeat(next);
    if (nextBlocked && nextBlocked !== blocked)
      players[nextBlocked].blockedPlayerEvents++;
    blocked = nextBlocked;
    if (
      next.phase !== state.phase &&
      state.phase !== "gameOver" &&
      next.phase !== "placement"
    )
      match.phaseTransitions.push({
        afterAction: index + 1,
        from: state.phase,
        to: next.phase,
      });
    match.longestNoCaptureRun = Math.max(
      match.longestNoCaptureRun,
      next.draw.turnsSinceCapture,
    );
    state = next;
  }
  if (state.phase !== "gameOver") return { ok: false, code: "notFinished" };
  if (state.winner)
    players[state.winner].comeback =
      players[state.winner === "A" ? "B" : "A"].maxPieceAdvantage >= 2;
  for (const seat of ["A", "B"] as const) {
    const p = players[seat];
    if (
      p.capturesMade !== state.players[seat].captured ||
      (p.firstPlacementJare && state.firstAdvantage !== seat) ||
      p.spaceMakingTurns > p.movementTurns ||
      p.repeatedJareEvents > p.jareEvents ||
      (p.turnsBeforeFirstCapture === null) !== (p.capturesMade === 0) ||
      (p.turnsBeforeFirstCapture !== null &&
        p.turnsBeforeFirstCapture >= p.movementTurns)
    )
      return { ok: false, code: "invariant" };
  }
  if (
    match.phaseTransitions.at(-1)?.afterAction !== input.actions.length ||
    match.longestNoCaptureRun > DRAW_TURN_LIMIT
  )
    return { ok: false, code: "invariant" };
  return { ok: true, stats: { v: STATS_V, replayV: 1, players, match } };
}

export function serializeMatchStats(stats: MatchStatsV1) {
  return JSON.stringify(matchStatsV1Schema.parse(stats));
}

export function readMatchStats(row: {
  statsStatus: string;
  statsV: number | null;
  statsJson: string | null;
}) {
  if (row.statsStatus === "none")
    return { ok: false, reason: "notDerived" } as const;
  if (row.statsStatus === "error")
    return { ok: false, reason: "derivationFailed" } as const;
  if (row.statsV !== STATS_V)
    return { ok: false, reason: "unsupportedVersion" } as const;
  if (row.statsStatus === "ok" && row.statsJson !== null) {
    try {
      return {
        ok: true,
        stats: matchStatsV1Schema.parse(JSON.parse(row.statsJson)),
      } as const;
    } catch {
      /* Bad stored statistics leave other panels available. */
    }
  }
  return { ok: false, reason: "invalid" } as const;
}
