import type { GameAction, GameState } from "@shaxda/game-engine";
import { DEFAULT_WEIGHTS } from "./evaluate";
import type { EvalWeights } from "./evaluate";
import { createRng } from "./rng";
import type { Rng } from "./rng";
import {
  bestActionSteps,
  finishSearch,
  playableActions,
  scoringSteps,
  type SearchSteps,
} from "./search";

/** Somali level names: fudud = easy, adag = hard. */
export const AI_LEVELS = ["fudud", "adag"] as const;

export type AiLevel = (typeof AI_LEVELS)[number];

/**
 * Easy plays like a beginner. On a careful turn it uses the full scoring
 * formula and considers the opponent's reply. On a careless turn it looks
 * one action ahead and only counts pieces and room to move, so it takes a
 * jare that is on offer but does not notice threats. It is also unsure
 * between moves of similar value.
 */
export const FUDUD = {
  /** Chance per turn of playing carefully. */
  carefulChance: 0.5,
  /** Random amount added to each action's score, in evaluation points. */
  noise: 40,
  /** Chance per turn of playing any legal action without thinking. */
  slipChance: 0.05,
} as const;

/** What a careless turn counts: pieces, room to move, and first advantage. */
const CARELESS_WEIGHTS: EvalWeights = {
  ...DEFAULT_WEIGHTS,
  placementPair: 0,
  quietPair: 0,
  closablePair: 0,
  openableJare: 0,
  protectedJare: 0,
};

/** Hard looks as far ahead as its budget allows. */
export const ADAG = {
  maxDepth: 64,
  /** Positions per decision when the host sets no budget. */
  maxNodes: 150_000,
} as const;

export interface ChooseActionOptions {
  level: AiLevel;
  /**
   * The same position, level, seed, and node budget always give the same
   * action, so any decision can be replayed.
   */
  seed: number;
  /** `adag` only: positions it may visit. Defaults to `ADAG.maxNodes`. */
  maxNodes?: number;
  /**
   * `adag` only: wall-clock cap in milliseconds. It answers with the best
   * action found so far, which makes the result depend on the device.
   */
  timeBudgetMs?: number;
  /** Clock for `timeBudgetMs`. Defaults to `Date.now`. */
  now?: () => number;
}

function* chooseEasy(
  state: GameState,
  rng: Rng,
  cooperative: boolean,
): SearchSteps<GameAction> {
  const actions = playableActions(state);
  const first = actions[0];

  if (first === undefined) {
    throw new Error("no playable action: the game is over");
  }
  if (actions.length === 1) return first;

  if (rng() < FUDUD.slipChance) {
    return actions[Math.floor(rng() * actions.length)] ?? first;
  }

  const careful = rng() < FUDUD.carefulChance;
  const scored = yield* scoringSteps(
    state,
    careful ? 2 : 1,
    careful ? DEFAULT_WEIGHTS : CARELESS_WEIGHTS,
    cooperative,
  );
  let best = first;
  let bestScore = -Infinity;

  for (const { action, score } of scored) {
    const unsure = score + (rng() * 2 - 1) * FUDUD.noise;
    if (unsure > bestScore) {
      bestScore = unsure;
      best = action;
    }
  }

  return best;
}

function* chooseHard(
  state: GameState,
  options: ChooseActionOptions,
  rng: Rng,
  cooperative: boolean,
): SearchSteps<GameAction> {
  let timeUp: (() => boolean) | undefined;

  if (options.timeBudgetMs !== undefined) {
    const now = options.now ?? Date.now;
    const deadline = now() + options.timeBudgetMs;
    timeUp = () => now() >= deadline;
  }

  const result = yield* bestActionSteps(
    state,
    {
      maxDepth: ADAG.maxDepth,
      maxNodes: options.maxNodes ?? ADAG.maxNodes,
      timeUp,
    },
    rng,
    cooperative,
  );
  return result.action;
}

/**
 * Picks an action for whoever must act in `state`. The result is always an
 * action the engine accepts, and never a resignation. Throws when the game
 * is over.
 */
export function chooseAction(
  state: GameState,
  options: ChooseActionOptions,
): GameAction;
/** Mobile hosts advance the iterator between input frames. Each yield is a search node. */
export function chooseAction(
  state: GameState,
  options: ChooseActionOptions,
  mode: "sliced",
): SearchSteps<GameAction>;
export function chooseAction(
  state: GameState,
  options: ChooseActionOptions,
  mode?: "sliced",
): GameAction | SearchSteps<GameAction> {
  const rng = createRng(options.seed);
  const sliced = mode === "sliced";
  const steps =
    options.level === "fudud"
      ? chooseEasy(state, rng, sliced)
      : chooseHard(state, options, rng, sliced);
  return sliced ? steps : finishSearch(steps);
}
