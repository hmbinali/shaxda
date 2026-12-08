// The H3 replay frame builder, shared by the web viewer and the mobile app.
// It never re-implements the rules: every frame comes from the engine adapter
// pinned to the stored rules and replay versions.
import {
  applyAction,
  completedJareLines,
  createInitialState,
  decodeCompactReplay,
  formsNewJare,
  serialize,
  type CompactReplay,
  type FirstAdvantageBy,
  type GameAction,
  type GameEndReason,
  type GameState,
  type JareLine,
  type Phase,
  type PlayerId,
} from "@shaxda/game-engine";

const replayV1 = {
  applyAction,
  createInitialState,
  decodeCompactReplay,
  serialize,
};

export type ReplayAdapter = typeof replayV1;

export function getReplayAdapter(
  rulesV: number,
  replayV: number,
): ReplayAdapter | null {
  return rulesV === 1 && replayV === 1 ? replayV1 : null;
}

export type ReadyReplay = {
  rulesV: number;
  replayV: number;
  replay: CompactReplay;
};

export type ReplayCue = {
  action: GameAction;
  jareLines: readonly JareLine[];
  firstAdvantage: { seat: PlayerId; by: FirstAdvantageBy } | null;
  phaseEntered: Phase | null;
};

export type ReplayFrame = { state: GameState; cue: ReplayCue | null };

export type ReplayFacts = {
  actionCount: number;
  startingSeat: PlayerId;
  winnerSeat: PlayerId | null;
  endReason: GameEndReason;
  firstAdvantageSeat: PlayerId | null;
  firstAdvantageBy: FirstAdvantageBy | null;
  players: Record<PlayerId, { piecesLeft: number; captured: number }>;
};

export function buildReplayCue(
  before: GameState,
  action: GameAction,
  after: GameState,
): ReplayCue {
  const point =
    action.type === "place"
      ? action.point
      : action.type === "move"
        ? action.to
        : null;
  const jareLines =
    point && formsNewJare(before.board, after.board, point, action.player)
      ? completedJareLines(after.board, point, action.player).filter(
          (line) => !line.every((id) => before.board[id] === action.player),
        )
      : [];
  const firstAdvantage =
    before.firstAdvantage === null && after.firstAdvantage !== null
      ? {
          seat: after.firstAdvantage,
          by: jareLines.length
            ? ("placementJare" as const)
            : ("noJareFallback" as const),
        }
      : null;
  return {
    action,
    jareLines,
    firstAdvantage,
    phaseEntered: before.phase !== after.phase ? after.phase : null,
  };
}

export function buildReplayFrames(
  data: ReadyReplay,
  facts: ReplayFacts,
  adapter = getReplayAdapter(data.rulesV, data.replayV),
):
  | { ok: true; frames: readonly ReplayFrame[] }
  | { ok: false; reason: "unsupportedVersion" }
  | { ok: false; reason: "illegalAction"; position: number }
  | { ok: false; reason: "ledgerMismatch"; field: string } {
  if (adapter === null) return { ok: false, reason: "unsupportedVersion" };
  const decoded = adapter.decodeCompactReplay(data.replay);
  if (!decoded.ok) {
    return {
      ok: false,
      reason: "illegalAction",
      position: decoded.actionIndex + 1,
    };
  }

  let state = adapter.createInitialState(data.replay.s);
  let firstAdvantageBy: FirstAdvantageBy | null = null;
  const frames: ReplayFrame[] = [{ state, cue: null }];
  for (const action of decoded.actions) {
    const result = adapter.applyAction(state, action);
    if (!result.ok)
      return { ok: false, reason: "illegalAction", position: frames.length };
    const cue = buildReplayCue(state, action, result.state);
    firstAdvantageBy = cue.firstAdvantage?.by ?? firstAdvantageBy;
    state = result.state;
    frames.push({ state, cue });
  }

  const pieces = Object.values(state.board);
  const onBoard = (seat: PlayerId) =>
    pieces.filter((owner) => owner === seat).length;
  const checks = {
    finalState: adapter.serialize(state) === adapter.serialize(decoded.state),
    actionCount: frames.length === facts.actionCount + 1,
    startingSeat: data.replay.s === facts.startingSeat,
    winnerSeat: state.winner === facts.winnerSeat,
    endReason:
      state.endReason === facts.endReason && state.phase === "gameOver",
    firstAdvantageSeat: state.firstAdvantage === facts.firstAdvantageSeat,
    firstAdvantageBy: firstAdvantageBy === facts.firstAdvantageBy,
    piecesLeft:
      onBoard("A") === facts.players.A.piecesLeft &&
      onBoard("B") === facts.players.B.piecesLeft,
    captured:
      state.players.A.captured === facts.players.A.captured &&
      state.players.B.captured === facts.players.B.captured,
  };
  const failure = Object.entries(checks).find(([, valid]) => !valid);
  return failure
    ? { ok: false, reason: "ledgerMismatch", field: failure[0] }
    : { ok: true, frames };
}

// A replay position is a plain decimal action count, clamped to the replay.
// Anything else (signs, exponents, whitespace, unsafe integers) opens at zero.
export function parseReplayPosition(
  raw: string | null | undefined,
  total: number,
): number {
  if (!raw || /[^0-9]/.test(raw)) return 0;
  const position = Number(raw);
  return Number.isSafeInteger(position) ? Math.min(position, total) : 0;
}
