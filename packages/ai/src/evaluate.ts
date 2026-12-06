import { ADJACENCY, JARE_LINES, POINT_IDS } from "@shaxda/game-engine";
import type {
  BoardOccupancy,
  GameState,
  PlayerId,
  PointId,
} from "@shaxda/game-engine";

/**
 * What the scoring formula counts for one player. Every field is a plain
 * count, so a test can check each idea on its own.
 */
export interface Features {
  /** Pieces on the board. */
  pieces: number;
  /** Empty points next to own pieces: how freely the player can move. */
  mobility: number;
  /** Lines with two own pieces and an empty third point. */
  pairs: number;
  /** Pairs whose empty point an own piece outside the line can step into. */
  closablePairs: number;
  /** Complete jare with a piece that can step out to an empty point. */
  openableJare: number;
  /**
   * Openable jare where the opponent cannot step into the vacated point, so
   * the jare can be re-formed for another capture (irmaan,
   * docs/shaxda_game.md §17).
   */
  protectedJare: number;
}

export interface EvalWeights {
  piece: number;
  mobility: number;
  /** A pair during placement: the next placement can complete it. */
  placementPair: number;
  /** A pair during movement that no own piece can close yet. */
  quietPair: number;
  closablePair: number;
  openableJare: number;
  protectedJare: number;
  /** Holding first advantage before movement starts (§10). */
  firstAdvantage: number;
}

export const DEFAULT_WEIGHTS: EvalWeights = {
  piece: 100,
  mobility: 3,
  placementPair: 8,
  quietPair: 4,
  closablePair: 90,
  openableJare: 15,
  protectedJare: 45,
  firstAdvantage: 40,
};

function otherPlayer(player: PlayerId): PlayerId {
  return player === "A" ? "B" : "A";
}

function inLine(line: readonly PointId[], point: PointId): boolean {
  return line[0] === point || line[1] === point || line[2] === point;
}

export function features(board: BoardOccupancy, player: PlayerId): Features {
  const opponent = otherPlayer(player);
  const result: Features = {
    pieces: 0,
    mobility: 0,
    pairs: 0,
    closablePairs: 0,
    openableJare: 0,
    protectedJare: 0,
  };

  for (const point of POINT_IDS) {
    if (board[point] !== player) continue;
    result.pieces += 1;
    for (const next of ADJACENCY[point]) {
      if (board[next] === null) result.mobility += 1;
    }
  }

  for (const line of JARE_LINES) {
    let own = 0;
    let gap: PointId | null = null;
    let gaps = 0;

    for (const point of line) {
      const occupant = board[point];
      if (occupant === player) own += 1;
      else if (occupant === null) {
        gap = point;
        gaps += 1;
      }
    }

    if (own === 2 && gaps === 1 && gap !== null) {
      result.pairs += 1;
      const canClose = ADJACENCY[gap].some(
        (next) => board[next] === player && !inLine(line, next),
      );
      if (canClose) result.closablePairs += 1;
      continue;
    }

    if (own !== 3) continue;

    let openable = false;
    let guarded = false;

    for (const point of line) {
      const exits = ADJACENCY[point].some(
        (next) => board[next] === null && !inLine(line, next),
      );
      if (!exits) continue;
      openable = true;
      // Once the piece steps out, only an opponent piece already next to the
      // vacated point could move in and block the return.
      const blockable = ADJACENCY[point].some(
        (next) => board[next] === opponent,
      );
      if (!blockable) guarded = true;
    }

    if (guarded) result.protectedJare += 1;
    else if (openable) result.openableJare += 1;
  }

  return result;
}

function sideScore(
  state: GameState,
  player: PlayerId,
  weights: EvalWeights,
): number {
  const counted = features(state.board, player);
  const beforeMovement =
    state.phase === "placement" || state.phase === "initialRemoval";
  let score = counted.pieces * weights.piece;

  if (state.phase === "placement") {
    score += counted.pairs * weights.placementPair;
  } else {
    score +=
      counted.mobility * weights.mobility +
      counted.closablePairs * weights.closablePair +
      (counted.pairs - counted.closablePairs) * weights.quietPair +
      counted.openableJare * weights.openableJare +
      counted.protectedJare * weights.protectedJare;
  }

  if (beforeMovement && state.firstAdvantage === player) {
    score += weights.firstAdvantage;
  }

  return score;
}

/**
 * Scores a position for `player`: positive is good for them. The score for
 * one player is always the negative of the score for the other.
 */
export function evaluate(
  state: GameState,
  player: PlayerId,
  weights: EvalWeights = DEFAULT_WEIGHTS,
): number {
  return (
    sideScore(state, player, weights) -
    sideScore(state, otherPlayer(player), weights)
  );
}
