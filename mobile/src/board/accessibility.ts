import type {
  BoardPointView,
  PointInteractionInvalidReason,
} from "@shaxda/board";
import { buildGameStatus } from "@shaxda/shared/game-view";
import {
  legalActions,
  type GameState,
  type PointId,
} from "@shaxda/game-engine";
import { learnContentSo, messages } from "@shaxda/i18n";
import { boardA11y } from "@shaxda/i18n/board-a11y";
import type { BoardProps } from "./types";

const game = messages.so.localGame;
const gallery = messages.so.boardGallery;

export function jareDescription(context: BoardProps["jareContext"]) {
  if (context === "repeatedJare") return gallery.fixtureLabels.repeatedJare;
  if (context === "irmaan")
    return learnContentSo.sections.find((section) => section.id === "irmaan")
      ?.navLabel;
}

// TODO(translation-review): Check the action hints with VoiceOver and TalkBack.
export function pointHint(
  point: BoardPointView,
  movable: boolean,
  state: GameState,
) {
  const action = game.tabletop.instructions;
  if (point.isSelected) return game.tabletop.cancel;
  if (point.isLegalHint) return gallery.legalHint + ". " + action.move;
  if (point.isRemovalTarget)
    return gallery.removalTarget + ". " + action.remove;
  if (point.isCaptureTarget)
    return gallery.captureTarget + ". " + action.capture;
  if (movable) return gallery.movablePiece;
  if (state.phase === "placement" && point.occupant === null)
    return action.place;
  return game.invalid.illegalPoint;
}

// TODO(translation-review): Check the spoken order of action, jare, turn and phase.
export function announcement(
  state: GameState,
  event: BoardProps["lastAction"],
  context: BoardProps["jareContext"],
) {
  const { announce: copy, playerNames, phases } = game;
  const { actingPlayer, isSpaceMaking, phase, winner } = buildGameStatus(state);
  const parts: string[] = [];
  if (event) {
    const { action, formedJare } = event;
    let description: string;
    switch (action.type) {
      case "place":
        description = `${copy.placed} ${action.point}`;
        break;
      case "move":
        description = `${copy.moved} ${action.from} ${copy.movedTo} ${action.to}`;
        break;
      case "capture":
        description = `${copy.captured} ${action.point}`;
        break;
      case "removeInitial":
        description = `${copy.removedInitial} ${action.point}`;
        break;
      case "resign":
        description = copy.resigned;
        break;
    }
    parts.push(
      playerNames[action.player] +
        " " +
        description +
        (formedJare ? " " + copy.jareFormed : "") +
        ".",
    );
    const label = formedJare && jareDescription(context);
    if (label) parts.push(label + ".");
  } else {
    parts.push(copy.stateSynced);
  }
  if (phase === "gameOver") {
    parts.push(winner ? `${copy.winner}: ${playerNames[winner]}.` : copy.draw);
  } else {
    parts.push(
      `${copy.turnPrefix}: ${playerNames[actingPlayer]}.`,
      `${copy.phasePrefix}: ${phases[phase]}.`,
    );
    if (isSpaceMaking) parts.push(copy.spaceMaking);
  }
  return parts.join(" ");
}

/** Spoken when a stone is chosen, so a screen-reader player hears where it may go. */
export function selectionAnnouncement(state: GameState, point: PointId) {
  const targets = legalActions(state).flatMap((action) =>
    action.type === "move" && action.from === point ? [action.to] : [],
  );
  const chosen = `${point}, ${gallery.selectedPoint}.`;
  return targets.length
    ? `${chosen} ${boardA11y.legalTargets}: ${targets.join(", ")}.`
    : chosen;
}

export const selectionCleared = boardA11y.selectionCleared;
/** Spoken for a tap the board rejected, since the flash and buzz are not. */
export function illegalInput(reason: PointInteractionInvalidReason) {
  return game.invalid[reason];
}
