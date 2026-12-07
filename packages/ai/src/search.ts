import { applyAction, formsNewJare, legalActions } from "@shaxda/game-engine";
import type { GameAction, GameState, PlayerId } from "@shaxda/game-engine";
import { DEFAULT_WEIGHTS, evaluate } from "./evaluate";
import type { EvalWeights } from "./evaluate";
import { shuffled } from "./rng";
import type { Rng } from "./rng";

/** Score of a certain win. A win found sooner scores slightly higher. */
export const WIN_SCORE = 1_000_000;
const PROVEN = WIN_SCORE - 10_000;
const TIME_CHECK_MASK = 255;

export interface SearchLimits {
  /** Deepest look-ahead to try, counted in single actions. */
  maxDepth: number;
  /** Positions the search may visit. Fixed budget, so results repeat. */
  maxNodes: number;
  /** Optional wall-clock stop from the host. Makes results machine-dependent. */
  timeUp?: () => boolean;
  weights?: EvalWeights;
}

export interface SearchOutcome {
  action: GameAction;
  /** Score of `action` for the acting player at the last finished depth. */
  score: number;
  /** Last depth that finished inside the budget. 0 when nothing was searched. */
  depth: number;
  nodes: number;
}

export interface ScoredAction {
  action: GameAction;
  score: number;
}

export type SearchSteps<T> = Generator<void, T, void>;

/** Synchronous callers run the same search without scheduling pauses. */
export function finishSearch<T>(steps: SearchSteps<T>): T {
  let step = steps.next();
  while (!step.done) step = steps.next();
  return step.value;
}

interface Context {
  cooperative: boolean;
  me: PlayerId;
  nodes: number;
  maxNodes: number;
  stopped: boolean;
  timeUp: (() => boolean) | undefined;
  weights: EvalWeights;
}

/** Every legal action except resigning. The AI never resigns. */
export function playableActions(state: GameState): GameAction[] {
  return legalActions(state).filter((action) => action.type !== "resign");
}

function isJareMove(state: GameState, action: GameAction): boolean {
  if (action.type !== "move") return false;

  const after = {
    ...state.board,
    [action.from]: null,
    [action.to]: action.player,
  };

  return formsNewJare(state.board, after, action.to, action.player);
}

/** Tries jare-forming moves first so the search can cut off sooner. */
function ordered(state: GameState, actions: GameAction[]): GameAction[] {
  if (state.phase !== "movement") return actions;

  const jare: GameAction[] = [];
  const rest: GameAction[] = [];

  for (const action of actions) {
    (isJareMove(state, action) ? jare : rest).push(action);
  }

  return jare.length > 0 ? [...jare, ...rest] : actions;
}

function next(state: GameState, action: GameAction): GameState {
  const result = applyAction(state, action);

  if (!result.ok) {
    throw new Error(`engine rejected a legal action: ${result.error}`);
  }

  return result.state;
}

function* search(
  state: GameState,
  depth: number,
  alpha: number,
  beta: number,
  ply: number,
  context: Context,
): SearchSteps<number> {
  context.nodes += 1;

  if (context.nodes > context.maxNodes) {
    context.stopped = true;
    return 0;
  }
  if (
    context.timeUp !== undefined &&
    (context.cooperative || (context.nodes & TIME_CHECK_MASK) === 0) &&
    context.timeUp()
  ) {
    context.stopped = true;
    return 0;
  }

  // One checkpoint per admitted position. The budget probe that stops
  // iterative deepening must not appear as an extra position to sliced hosts.
  if (context.cooperative) yield;

  if (state.phase === "gameOver") {
    if (state.winner === null) return 0;
    return state.winner === context.me ? WIN_SCORE - ply : ply - WIN_SCORE;
  }

  // Never judge a position in the middle of a capture: finish it first.
  if (depth <= 0 && state.phase !== "capture") {
    return evaluate(state, context.me, context.weights);
  }

  const actions = ordered(state, playableActions(state));
  const first = actions[0];

  if (first === undefined) {
    return evaluate(state, context.me, context.weights);
  }

  // Turns do not strictly alternate (a capture follows a jare, and a blocked
  // player's opponent moves again), so ask the engine who acts here.
  const maximizing = first.player === context.me;
  let best = maximizing ? -Infinity : Infinity;

  for (const action of actions) {
    const value = yield* search(
      next(state, action),
      depth - 1,
      alpha,
      beta,
      ply + 1,
      context,
    );

    if (context.stopped) return 0;

    if (maximizing) {
      if (value > best) best = value;
      if (best > alpha) alpha = best;
    } else {
      if (value < best) best = value;
      if (best < beta) beta = best;
    }

    if (alpha >= beta) break;
  }

  return best;
}

function createContext(
  me: PlayerId,
  limits: SearchLimits,
  cooperative: boolean,
): Context {
  return {
    cooperative,
    me,
    nodes: 0,
    maxNodes: limits.maxNodes,
    stopped: false,
    timeUp: limits.timeUp,
    weights: limits.weights ?? DEFAULT_WEIGHTS,
  };
}

/**
 * Looks ahead one depth at a time until the budget runs out, and returns the
 * best action from the last depth that finished. `rng` only breaks ties
 * between equally good actions.
 */
export function findBestAction(
  state: GameState,
  limits: SearchLimits,
  rng: Rng,
): SearchOutcome {
  return finishSearch(bestActionSteps(state, limits, rng, false));
}

export function* bestActionSteps(
  state: GameState,
  limits: SearchLimits,
  rng: Rng,
  cooperative: boolean,
): SearchSteps<SearchOutcome> {
  let actions = ordered(state, shuffled(playableActions(state), rng));
  const first = actions[0];

  if (first === undefined) {
    throw new Error("no playable action: the game is over");
  }
  if (actions.length === 1) {
    return { action: first, score: 0, depth: 0, nodes: 0 };
  }

  const context = createContext(first.player, limits, cooperative);
  let best: SearchOutcome = { action: first, score: 0, depth: 0, nodes: 0 };

  for (let depth = 1; depth <= limits.maxDepth; depth += 1) {
    let alpha = -Infinity;
    let leader = first;

    for (const action of actions) {
      const value = yield* search(
        next(state, action),
        depth - 1,
        alpha,
        Infinity,
        1,
        context,
      );

      if (context.stopped) break;

      if (value > alpha) {
        alpha = value;
        leader = action;
      }
    }

    if (context.stopped) break;

    best = { action: leader, score: alpha, depth, nodes: context.nodes };

    // A forced win or loss will not change with more depth.
    if (Math.abs(alpha) >= PROVEN) break;

    // Search the current favourite first on the next, deeper pass.
    const favourite = leader;
    actions = [favourite, ...actions.filter((action) => action !== favourite)];
  }

  return { ...best, nodes: Math.min(context.nodes, limits.maxNodes) };
}

/**
 * Gives every playable action its exact score at a fixed depth, in engine
 * order. Slower than `findBestAction`, and meant for shallow depths where
 * the caller wants to compare all actions, not just find the best one.
 */
export function scoreActions(
  state: GameState,
  depth: number,
  weights: EvalWeights = DEFAULT_WEIGHTS,
): ScoredAction[] {
  return finishSearch(scoringSteps(state, depth, weights, false));
}

export function* scoringSteps(
  state: GameState,
  depth: number,
  weights: EvalWeights,
  cooperative: boolean,
): SearchSteps<ScoredAction[]> {
  const actions = playableActions(state);
  const first = actions[0];

  if (first === undefined) {
    throw new Error("no playable action: the game is over");
  }

  const context = createContext(
    first.player,
    {
      maxDepth: depth,
      maxNodes: Number.MAX_SAFE_INTEGER,
      weights,
    },
    cooperative,
  );

  const scores: ScoredAction[] = [];
  for (const action of actions) {
    const score = yield* search(
      next(state, action),
      depth - 1,
      -Infinity,
      Infinity,
      1,
      context,
    );
    scores.push({ action, score });
  }
  return scores;
}
