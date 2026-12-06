import {
  applyAction,
  createInitialState,
  formsNewJare,
} from "@shaxda/game-engine";
import type {
  GameAction,
  GameEndReason,
  GameState,
  PlayerId,
} from "@shaxda/game-engine";
import type { EvalWeights } from "./evaluate";
import { chooseAction } from "./levels";
import type { AiLevel } from "./levels";
import { createRng } from "./rng";
import { findBestAction, playableActions } from "./search";

/**
 * The arena plays bots against each other so a change to the AI can be
 * judged by results. It is a development tool, not part of the game.
 */
export interface Bot {
  name: string;
  choose: (state: GameState, seed: number) => GameAction;
}

const MAX_PLIES = 5_000;
const SEED_RANGE = 2 ** 32;

function pick<T>(items: readonly T[], seed: number): T {
  const item = items[Math.floor(createRng(seed)() * items.length)];

  if (item === undefined) {
    throw new Error("no playable action: the game is over");
  }

  return item;
}

function formsJare(state: GameState, action: GameAction): boolean {
  if (action.type !== "move") return false;

  const after = {
    ...state.board,
    [action.from]: null,
    [action.to]: action.player,
  };

  return formsNewJare(state.board, after, action.to, action.player);
}

/** Plays any legal action. */
export const randomBot: Bot = {
  name: "random",
  choose: (state, seed) => pick(playableActions(state), seed),
};

/** Takes a jare when one is on offer, and otherwise plays at random. */
export const greedyBot: Bot = {
  name: "greedy",
  choose: (state, seed) => {
    const actions = playableActions(state);
    const jare = actions.filter((action) => formsJare(state, action));

    return pick(jare.length > 0 ? jare : actions, seed);
  },
};

/** Looks exactly `depth` actions ahead with the full scoring formula. */
export function lookAheadBot(depth: number, weights?: EvalWeights): Bot {
  return {
    name: `look-${depth}`,
    choose: (state, seed) =>
      findBestAction(
        state,
        { maxDepth: depth, maxNodes: 2_000_000, weights },
        createRng(seed),
      ).action,
  };
}

/** One of the shipped levels. `maxNodes` overrides the `adag` budget. */
export function levelBot(level: AiLevel, maxNodes?: number): Bot {
  return {
    name: maxNodes === undefined ? level : `${level}:${maxNodes}`,
    choose: (state, seed) => chooseAction(state, { level, seed, maxNodes }),
  };
}

export interface GameOptions {
  /** Who places first. */
  starting: PlayerId;
  seed: number;
  /** Random opening actions, so repeated games differ. Defaults to 0. */
  openingRandomPlies?: number;
}

export interface GameResult {
  winner: PlayerId | null;
  endReason: GameEndReason | null;
  /** Actions played, by both seats together. */
  plies: number;
}

export function playGame(
  bots: Record<PlayerId, Bot>,
  options: GameOptions,
): GameResult {
  const rng = createRng(options.seed);
  const openingRandomPlies = options.openingRandomPlies ?? 0;
  let state = createInitialState(options.starting);
  let plies = 0;

  while (state.phase !== "gameOver") {
    if (plies >= MAX_PLIES) {
      throw new Error(`game did not finish within ${MAX_PLIES} actions`);
    }

    const actions = playableActions(state);
    const actor = actions[0]?.player;

    if (actor === undefined) {
      throw new Error(`no playable action in phase ${state.phase}`);
    }

    const seed = Math.floor(rng() * SEED_RANGE);
    const action =
      plies < openingRandomPlies
        ? pick(actions, seed)
        : bots[actor].choose(state, seed);
    const result = applyAction(state, action);

    if (!result.ok) {
      throw new Error(
        `${bots[actor].name} played an illegal ${action.type}: ${result.error}`,
      );
    }

    state = result.state;
    plies += 1;
  }

  return { winner: state.winner, endReason: state.endReason, plies };
}

export interface MatchOptions {
  games: number;
  seed: number;
  openingRandomPlies?: number;
}

export interface MatchResult {
  games: number;
  /** Counted for the first bot. */
  wins: number;
  draws: number;
  losses: number;
  /** Wins plus half the draws, as a share of games (0 to 1). */
  score: number;
  averagePlies: number;
}

/**
 * Plays `games` games. The bots swap seats every game and swap who places
 * first every two games, so neither side keeps an advantage.
 */
export function playMatch(
  bot: Bot,
  opponent: Bot,
  options: MatchOptions,
): MatchResult {
  const rng = createRng(options.seed);
  let wins = 0;
  let draws = 0;
  let losses = 0;
  let plies = 0;

  for (let game = 0; game < options.games; game += 1) {
    const seat: PlayerId = game % 2 === 0 ? "A" : "B";
    const starting: PlayerId = game % 4 < 2 ? "A" : "B";
    const bots =
      seat === "A" ? { A: bot, B: opponent } : { A: opponent, B: bot };
    const result = playGame(bots, {
      starting,
      seed: Math.floor(rng() * SEED_RANGE),
      openingRandomPlies: options.openingRandomPlies,
    });

    plies += result.plies;
    if (result.winner === null) draws += 1;
    else if (result.winner === seat) wins += 1;
    else losses += 1;
  }

  return {
    games: options.games,
    wins,
    draws,
    losses,
    score: options.games === 0 ? 0 : (wins + draws / 2) / options.games,
    averagePlies: options.games === 0 ? 0 : plies / options.games,
  };
}
