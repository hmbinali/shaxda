import { createRng, playableActions } from "@shaxda/ai";
import type { GameAction, GameState } from "@shaxda/game-engine";
import { scheduleComputerMove } from "@/features/local/computerMove";

/**
 * The training partner for the first game: a softer opponent than `fudud`.
 * This share of its actions is a random legal action; the rest come from
 * `fudud`. The share was set with the arena in `packages/ai`
 * (docs/mobile/learn-onboarding.md §5).
 */
export const RANDOM_SHARE = 0.5;

/** A random legal action when this turn is a careless one, else null. */
export function carelessAction(
  state: GameState,
  seed: number,
): GameAction | null {
  const rng = createRng(seed);
  if (rng() >= RANDOM_SHARE) return null;
  const actions = playableActions(state);
  return actions[Math.floor(rng() * actions.length)] ?? null;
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
    const careless = carelessAction(state, seed);
    if (careless) onMove(careless);
    else cancelSearch = scheduleComputerMove(state, "fudud", seed, onMove);
  }, delayMs);
  return () => {
    clearTimeout(timer);
    cancelSearch?.();
  };
}
