import {
  getActingPlayer,
  type GameAction,
  type GameState,
} from "@shaxda/game-engine";
import { messages } from "@shaxda/i18n";
import { useEffect, useRef } from "react";
import { AccessibilityInfo } from "react-native";
import { haptic, playSound } from "../feel";
import { loadFeelPreferences } from "../feel/preferences";
import { preloadSounds } from "../feel/sound";
import type { BoardProps } from "./types";

// TODO(translation-review): Review action and turn phrasing together on a screen reader.
function announceAction(state: GameState, action: GameAction, jare: boolean) {
  const { announce: copy, playerNames, phases } = messages.so.localGame;
  const name = playerNames[action.player];
  let actionText: string;
  switch (action.type) {
    case "place":
      actionText = `${copy.placed} ${action.point}`;
      break;
    case "move":
      actionText = `${copy.moved} ${action.from} ${copy.movedTo} ${action.to}`;
      break;
    case "capture":
      actionText = `${copy.captured} ${action.point}`;
      break;
    case "removeInitial":
      actionText = `${copy.removedInitial} ${action.point}`;
      break;
    case "resign":
      actionText = copy.resigned;
      break;
  }
  const status =
    state.phase === "gameOver"
      ? state.winner
        ? `${copy.winner}: ${playerNames[state.winner]}.`
        : copy.draw
      : `${copy.turnPrefix}: ${playerNames[getActingPlayer(state)]}. ${copy.phasePrefix}: ${phases[state.phase]}.`;
  AccessibilityInfo.announceForAccessibility(
    `${name} ${actionText}${jare ? " " + copy.jareFormed : ""}. ${status}`,
  );
}

export function useBoardFeedback({
  state,
  lastAction,
  invalidNonce = 0,
  muted = false,
  interactive,
}: BoardProps) {
  const seenAction = useRef(lastAction?.nonce);
  const seenInvalid = useRef(invalidNonce);
  const wasInteractive = useRef(interactive);
  useEffect(() => {
    if (!muted) {
      void loadFeelPreferences();
      void preloadSounds();
    }
  }, [muted]);
  useEffect(() => {
    const live = interactive || wasInteractive.current;
    wasInteractive.current = interactive;
    if (!lastAction || seenAction.current === lastAction.nonce) return;
    seenAction.current = lastAction.nonce;
    const { action, formedJare } = lastAction;
    // Replay controls own announcements about manual steps and scrubbing.
    if (live) announceAction(state, action, formedJare);
    if (muted) return;
    const cue = action.type === "removeInitial" ? "capture" : action.type;
    if (cue !== "resign") playSound(cue);
    if (formedJare) playSound("jare");
    if (state.phase === "gameOver") {
      playSound(state.winner === null ? "draw" : "win");
      if (state.winner !== null) void haptic("win");
      else if (cue !== "resign") void haptic(cue);
    } else if (cue !== "resign") {
      void haptic(formedJare ? "jare" : cue);
    }
  }, [state, lastAction, muted, interactive]);
  useEffect(() => {
    if (invalidNonce === seenInvalid.current) return;
    seenInvalid.current = invalidNonce;
    if (muted) return;
    void haptic("invalid");
    playSound("invalid");
  }, [invalidNonce, muted]);
}
