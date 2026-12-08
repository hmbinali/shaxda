import { createRng } from "@shaxda/ai";
import type { GameAction, GameState } from "@shaxda/game-engine";
import { scheduleComputerMove } from "@/features/local/computerMove";
import { stonesOnBoard } from "./coach";
import { LEARNER, OPPONENT, formsJare, playable } from "./lessonEngine";

/**
 * The training partner for the first game. It is much softer than `fudud`,
 * so a new player wins their first game.
 *
 * Most of its turns are quiet: a random legal action that does not complete
 * a jare. It plays a real `fudud` move only while it has fewer stones than
 * the learner, and then only on some turns. So it can answer a capture, but
 * it cannot run away with the game. The numbers come from the arena in
 * `packages/ai` (docs/mobile/learn-onboarding.md §5).
 */
export const QUIET_SHARE = 0.7;

/** A quiet legal action for this turn, or null when the turn is a `fudud` one. */
export function quietAction(state: GameState, seed: number): GameAction | null {
  const rng = createRng(seed);
  const serious = rng() >= QUIET_SHARE;
  const behind = stonesOnBoard(state, OPPONENT) < stonesOnBoard(state, LEARNER);
  if (serious && behind) return null;
  const actions = playable(state, OPPONENT);
  const quiet = actions.filter((action) => !formsJare(state, action));
  const pool = quiet.length > 0 ? quiet : actions;
  return pool[Math.floor(rng() * pool.length)] ?? null;
}

/** Plays the training partner's turn after `delayMs`. Returns a cancel function. */
export function scheduleSparringMove(
  state: GameState,
  seed: number,
  onMove: (action: GameAction) => void,
  delayMs: number,
): () => void {
  let cancelSearch: (() => void) | undefined;
  const timer = setTimeout(() => {
    const quiet = quietAction(state, seed);
    if (quiet) onMove(quiet);
    else cancelSearch = scheduleComputerMove(state, "fudud", seed, onMove);
  }, delayMs);
  return () => {
    clearTimeout(timer);
    cancelSearch?.();
  };
}
