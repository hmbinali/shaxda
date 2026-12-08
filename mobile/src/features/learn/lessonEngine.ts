import {
  mapPointClick,
  type PointInteractionInvalidReason,
} from "@shaxda/board";
import {
  applyAction,
  encodeAction,
  legalActions,
  type GameAction,
  type GameState,
  type PlayerId,
  type PointId,
} from "@shaxda/game-engine";
import type { BoardProps } from "@/board";

/** The learner always sits in seat A; the lesson plays seat B. */
export const LEARNER: PlayerId = "A";
export const OPPONENT: PlayerId = "B";

export type PlayAction = Exclude<GameAction, { type: "resign" }>;

/** The learner acts. */
export interface DoStep {
  kind: "do";
  /** The coach line shown while this step waits. */
  text: string;
  /** Shown after a tap the step does not accept. */
  nudge: string;
  /**
   * Narrows the engine's legal actions to the ones this step teaches.
   * Leave it out to accept every legal action.
   */
  accepts?: (action: PlayAction, state: GameState) => boolean;
  /** When to mark the accepted points on the board. */
  mark: "always" | "afterMiss" | "never";
  /**
   * A few points to ring when the step accepts far more than a learner can
   * take in at once. They only catch the eye: every accepted action still
   * counts.
   */
  suggest?: readonly PointId[];
}

/** The lesson plays seat B after a short pause. */
export interface ReplyStep {
  kind: "reply";
  /** Must return one of the engine's legal actions for the position. */
  choose: (state: GameState) => PlayAction;
}

export type Step = DoStep | ReplyStep;

export interface Beat {
  id: string;
  title: string;
  initial: GameState;
  steps: readonly Step[];
  /** The coach line once every step is finished. */
  done: string;
  jareContext?: BoardProps["jareContext"];
}

export function sameAction(a: GameAction, b: GameAction): boolean {
  return a.player === b.player && encodeAction(a) === encodeAction(b);
}

/** Every legal action for `player` here, without resignation. */
export function playable(state: GameState, player: PlayerId): PlayAction[] {
  return legalActions(state).filter(
    (action): action is PlayAction =>
      action.type !== "resign" && action.player === player,
  );
}

/** The position after a legal action. Throws on an action the engine rejects. */
export function after(state: GameState, action: GameAction): GameState {
  const result = applyAction(state, action);
  if (!result.ok) throw new Error(`illegal lesson action: ${result.error}`);
  return result.state;
}

/** True when this legal action newly completes a jare for its player. */
export function formsJare(state: GameState, action: PlayAction): boolean {
  const next = after(state, action);
  if (action.type === "move") return next.phase === "capture";
  // A placement jare never captures; the engine records only the first one.
  return (
    action.type === "place" &&
    state.firstAdvantage === null &&
    next.firstAdvantage === action.player
  );
}

/** The learner's legal actions that the step accepts. Always a subset of the engine's. */
export function acceptedActions(step: DoStep, state: GameState): PlayAction[] {
  const legal = playable(state, LEARNER);
  return step.accepts
    ? legal.filter((action) => step.accepts!(action, state))
    : legal;
}

/**
 * The points to mark for a step. A move marks its stone first, and its
 * destination once the stone is chosen.
 */
export function markedPoints(
  accepted: readonly PlayAction[],
  selected: PointId | null,
): PointId[] {
  const points = new Set<PointId>();
  const fromSelected = accepted.some(
    (action) => action.type === "move" && action.from === selected,
  );
  for (const action of accepted) {
    if (action.type !== "move") points.add(action.point);
    else if (!fromSelected) points.add(action.from);
    else if (action.from === selected) points.add(action.to);
  }
  return [...points];
}

/**
 * The points to ring on the board. A step with suggestions rings only those
 * that are still open; any other step rings every marked point.
 */
export function ringedPoints(
  step: DoStep,
  accepted: readonly PlayAction[],
  selected: PointId | null,
): PointId[] {
  const marked = markedPoints(accepted, selected);
  return step.suggest
    ? step.suggest.filter((point) => marked.includes(point))
    : marked;
}

export type TapResult =
  | { type: "apply"; action: PlayAction }
  | { type: "select"; point: PointId }
  | { type: "deselect" }
  /** Legal under the rules, but not what this step teaches. */
  | { type: "offScript" }
  | { type: "invalid"; reason: PointInteractionInvalidReason };

/** What a tap means in a step. The rules come from `mapPointClick`. */
export function interpretTap(
  state: GameState,
  accepted: readonly PlayAction[],
  selected: PointId | null,
  point: PointId,
): TapResult {
  const result = mapPointClick(state, selected, point);
  switch (result.type) {
    case "apply": {
      const { action } = result;
      return action.type !== "resign" &&
        accepted.some((candidate) => sameAction(candidate, action))
        ? { type: "apply", action }
        : { type: "offScript" };
    }
    case "select":
      return accepted.some(
        (action) => action.type === "move" && action.from === result.selected,
      )
        ? { type: "select", point: result.selected }
        : { type: "offScript" };
    case "deselect":
      return { type: "deselect" };
    case "invalid":
      return result;
  }
}

/** Seat B's reply for a step. Throws unless the engine lists it as legal. */
export function opponentReply(step: ReplyStep, state: GameState): PlayAction {
  const action = step.choose(state);
  if (!playable(state, OPPONENT).some((legal) => sameAction(legal, action)))
    throw new Error(`lesson reply is not legal: ${encodeAction(action)}`);
  return action;
}

/**
 * A reply that plays the first preferred action that is legal, and otherwise
 * the first legal action that does not complete a jare.
 */
export function replyWith(...preferred: PlayAction[]): ReplyStep {
  return {
    kind: "reply",
    choose(state) {
      const legal = playable(state, OPPONENT);
      const choice =
        preferred.find((action) =>
          legal.some((candidate) => sameAction(candidate, action)),
        ) ??
        legal.find((action) => !formsJare(state, action)) ??
        legal[0];
      if (!choice) throw new Error("the lesson opponent has no legal action");
      return choice;
    },
  };
}
