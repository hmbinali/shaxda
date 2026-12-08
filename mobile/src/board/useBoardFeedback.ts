import { POINT_IDS } from "@shaxda/game-engine";
import { useEffect, useLayoutEffect, useRef } from "react";
import { AccessibilityInfo } from "react-native";
import { haptic, playSound } from "../feel";
import { celebrateWin } from "../feel/haptics";
import { loadFeelPreferences } from "../feel/preferences";
import { preloadSounds } from "../feel/sound";
import type { BoardProps } from "./types";
import {
  announcement,
  selectionAnnouncement,
  selectionCleared,
} from "./accessibility";

export function useBoardFeedback({
  state,
  lastAction,
  invalidNonce = 0,
  muted = false,
  interactive,
  onPointPress,
  replayCue,
  jareContext,
  selected = null,
  viewer,
}: BoardProps) {
  const celebration = useRef<AbortController | null>(null);
  useLayoutEffect(
    () => () => celebration.current?.abort(),
    [muted, lastAction?.nonce],
  );
  const seenAction = useRef(lastAction?.nonce);
  const seenInvalid = useRef(invalidNonce);
  const previousState = useRef(state);
  const wasInteractive = useRef(interactive);
  useEffect(() => {
    if (!muted) {
      void loadFeelPreferences();
      void preloadSounds();
    }
  }, [muted]);
  // Dispatch warm audio in the same commit as the native action animation.
  useLayoutEffect(() => {
    // A live opponent may take consecutive actions while this seat is disabled.
    // A replay owns its speech when stepping or scrubbing.
    const live =
      !replayCue && (onPointPress || interactive || wasInteractive.current);
    wasInteractive.current = interactive;
    const previous = previousState.current;
    previousState.current = state;
    if (!lastAction) {
      if (
        live &&
        previous !== state &&
        (previous.phase !== state.phase ||
          previous.currentPlayer !== state.currentPlayer ||
          previous.winner !== state.winner ||
          POINT_IDS.some((id) => previous.board[id] !== state.board[id]))
      ) {
        seenAction.current = undefined;
        AccessibilityInfo.announceForAccessibility(
          announcement(state, null, undefined),
        );
      }
      return;
    }
    if (seenAction.current === lastAction.nonce) return;
    seenAction.current = lastAction.nonce;
    const { action, formedJare } = lastAction;
    if (live)
      AccessibilityInfo.announceForAccessibility(
        announcement(state, lastAction, jareContext),
      );
    if (muted) return;
    const cue = action.type === "removeInitial" ? "capture" : action.type;
    if (cue !== "resign") playSound(cue);
    if (formedJare) playSound("jare");
    if (state.phase === "gameOver") {
      // On a shared device the winner is always in the room. A device that
      // plays one seat hears a loss when the other seat wins.
      const lost =
        viewer !== undefined &&
        state.winner !== null &&
        state.winner !== viewer;
      playSound(state.winner === null ? "draw" : lost ? "loss" : "win");
      if (lost) void haptic("loss");
      else if (state.winner !== null) {
        celebration.current = new AbortController();
        void celebrateWin(celebration.current.signal);
      } else if (cue !== "resign") void haptic(cue);
    } else if (cue !== "resign") {
      void haptic(formedJare ? "jare" : cue);
    }
  }, [
    state,
    lastAction,
    muted,
    interactive,
    onPointPress,
    replayCue,
    jareContext,
    viewer,
  ]);
  // A screen-reader player cannot see the highlighted stone and its targets.
  const seenSelection = useRef({ selected, state });
  useEffect(() => {
    const previous = seenSelection.current;
    seenSelection.current = { selected, state };
    if (!interactive || previous.selected === selected) return;
    if (selected !== null)
      AccessibilityInfo.announceForAccessibility(
        selectionAnnouncement(state, selected),
      );
    // An applied move also clears the choice; its own announcement covers it.
    else if (previous.state === state)
      AccessibilityInfo.announceForAccessibility(selectionCleared);
  }, [selected, state, interactive]);
  useEffect(() => {
    if (invalidNonce === seenInvalid.current) return;
    seenInvalid.current = invalidNonce;
    // Speech for a rejected tap belongs to whoever rejected it: the selection
    // hook names the illegal point, a lesson speaks its own retry hint.
    if (muted) return;
    void haptic("invalid");
    playSound("invalid");
  }, [invalidNonce, muted]);
}
