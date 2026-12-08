import { createRng, findBestAction } from "@shaxda/ai";
import {
  JARE_LINES,
  POINT_IDS,
  completesJare,
  formsNewJare,
  getActingPlayer,
  getLegalMoves,
  type GameAction,
  type GameState,
} from "@shaxda/game-engine";
import { learnOnboarding } from "@shaxda/i18n/learn-onboarding";
import {
  LEARNER,
  OPPONENT,
  after,
  formsJare,
  playable,
  type PlayAction,
} from "./lessonEngine";

const copy = learnOnboarding.game;

export type TipKind =
  | "capture"
  | "remove"
  | "makeSpace"
  | "jareChance"
  | "threat"
  | "openClose"
  | "place"
  | "move"
  | "blocked"
  | "waiting";

export interface CoachTip {
  kind: TipKind;
  text: string;
  /** Legal actions worth marking on the board. Empty when the tip is only words. */
  actions: readonly PlayAction[];
}

/** The learner's legal actions that complete a jare that counts right now. */
export function jareChances(state: GameState): PlayAction[] {
  return playable(state, LEARNER).filter((action) => formsJare(state, action));
}

/**
 * The learner's placements that stop the opponent from completing the first
 * jare on its next turn. Only placement can block by occupying the point.
 */
export function blockingPlacements(state: GameState): PlayAction[] {
  if (state.phase !== "placement" || state.firstAdvantage !== null) return [];
  return playable(state, LEARNER).filter(
    (action) =>
      action.type === "place" &&
      completesJare(
        { ...state.board, [action.point]: OPPONENT },
        action.point,
        OPPONENT,
      ),
  );
}

/** True when the opponent could complete a new jare with its next move. */
export function opponentThreatens(state: GameState): boolean {
  if (state.phase === "placement") return blockingPlacements(state).length > 0;
  return getLegalMoves(state, OPPONENT).some(({ from, to }) =>
    formsNewJare(
      state.board,
      { ...state.board, [from]: null, [to]: OPPONENT },
      to,
      OPPONENT,
    ),
  );
}

/**
 * The learner's moves that leave the opponent without a jare to complete.
 * In movement a threat can only be stopped by stepping into its gap.
 */
export function blockingMoves(state: GameState): PlayAction[] {
  if (state.phase !== "movement" || !opponentThreatens(state)) return [];
  return playable(state, LEARNER).filter((action) => {
    const next = after(state, action);
    return next.phase === "movement" && !opponentThreatens(next);
  });
}

function hasStandingJare(state: GameState): boolean {
  return JARE_LINES.some((line) =>
    line.every((point) => state.board[point] === LEARNER),
  );
}

/** The one coach line for a position. The first matching rule wins. */
export function coachTip(state: GameState): CoachTip {
  const tip = (
    kind: TipKind,
    text: string,
    actions: readonly PlayAction[] = [],
  ): CoachTip => ({ kind, text, actions });
  const learnerBlocked =
    state.phase === "movement" && state.currentPlayer === LEARNER;
  if (getActingPlayer(state) !== LEARNER)
    return learnerBlocked
      ? tip("blocked", copy.blocked)
      : tip("waiting", learnOnboarding.ui.waiting);
  if (state.phase === "capture") return tip("capture", copy.capture);
  if (state.phase === "initialRemoval") return tip("remove", copy.remove);
  if (state.phase === "movement" && state.currentPlayer !== LEARNER)
    return tip("makeSpace", copy.makeSpace);
  const [chance] = jareChances(state);
  if (chance) return tip("jareChance", copy.jareChance, [chance]);
  // A warning is only useful when the learner can do something about it.
  const [block] =
    state.phase === "placement"
      ? blockingPlacements(state)
      : blockingMoves(state);
  if (block) return tip("threat", copy.threat, [block]);
  if (state.phase === "placement") return tip("place", copy.place);
  return hasStandingJare(state)
    ? tip("openClose", copy.openClose)
    : tip("move", copy.move);
}

/** What just happened, when the learner should be told. Null for ordinary turns. */
export function eventLine(
  before: GameState,
  action: GameAction,
  state: GameState,
): string | null {
  const lines: string[] = [];
  if (action.player === OPPONENT && action.type === "capture")
    lines.push(copy.opponentCaptured);
  if (action.player === OPPONENT && action.type === "removeInitial")
    lines.push(copy.opponentRemoved);
  if (before.phase === "initialRemoval" && state.phase === "movement")
    lines.push(copy.movementBegins);
  return lines.length ? lines.join(" ") : null;
}

/** Search budget for a hint: two actions ahead is quick on any phone. */
const HINT_LIMITS = { maxDepth: 2, maxNodes: 4_000 } as const;

/** One good legal action for the learner, from the same search the AI uses. */
export function hintAction(state: GameState): PlayAction | null {
  if (state.phase === "gameOver" || getActingPlayer(state) !== LEARNER)
    return null;
  // The coach's own suggestion comes first: a jare to make or to stop.
  const [suggested] = coachTip(state).actions;
  if (suggested) return suggested;
  // A fixed seed: asking twice in one position marks the same action.
  const { action } = findBestAction(state, HINT_LIMITS, createRng(1));
  return action.type === "resign" ? null : action;
}

export function stonesOnBoard(state: GameState, player: "A" | "B"): number {
  return POINT_IDS.filter((point) => state.board[point] === player).length;
}
