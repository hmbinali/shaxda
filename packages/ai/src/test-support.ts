import { applyAction, createInitialState } from "@shaxda/game-engine";
import type {
  GameAction,
  GameState,
  PlayerId,
  PointId,
} from "@shaxda/game-engine";

/** Applies an action that the test expects to be legal. */
export function apply(state: GameState, action: GameAction): GameState {
  const result = applyAction(state, action);

  if (!result.ok) {
    throw new Error(
      `expected ${action.type} to succeed, got "${result.error}"`,
    );
  }

  return result.state;
}

/**
 * Builds a movement-phase position directly from piece lists, as if
 * placement and both initial removals had already happened.
 */
export function movementState(
  pieces: Record<PlayerId, readonly PointId[]>,
  toMove: PlayerId,
): GameState {
  const base = createInitialState("A");
  const board = { ...base.board };

  for (const point of pieces.A) board[point] = "A";
  for (const point of pieces.B) board[point] = "B";

  return {
    ...base,
    phase: "movement",
    board,
    currentPlayer: toMove,
    firstAdvantage: "A",
    initialRemoval: { removedBy: { A: true, B: true } },
    players: {
      A: { inHand: 0, captured: Math.max(0, 11 - pieces.B.length) },
      B: { inHand: 0, captured: Math.max(0, 11 - pieces.A.length) },
    },
  };
}
