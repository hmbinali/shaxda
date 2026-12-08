import { mapPointClick } from "@shaxda/board";
import type { GameAction, GameState, PointId } from "@shaxda/game-engine";
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { AccessibilityInfo } from "react-native";
import { illegalInput } from "./accessibility";
import type { BoardSelection } from "./types";

export function useBoardSelection(
  state: GameState,
  options: { onAction: (action: GameAction) => void; enabled?: boolean },
): BoardSelection {
  const { onAction, enabled = true } = options;
  // A selection belongs to the position it was made in, so a new position
  // always clears a half-made move.
  const [selection, setSelection] = useState<{
    state: GameState;
    point: PointId;
  } | null>(null);
  const selected = selection?.state === state ? selection.point : null;
  const pending = useRef(selection);
  useLayoutEffect(() => {
    pending.current = selection;
  }, [selection, state]);
  const setSelected = useCallback(
    (point: PointId | null) => {
      const next = point === null ? null : { state, point };
      pending.current = next;
      setSelection(next);
    },
    [state],
  );
  if (selection && selection.state !== state) setSelection(null);
  const [invalidNonce, setInvalidNonce] = useState(0);

  const onPointPress = useCallback(
    (point: PointId) => {
      if (!enabled) return;
      // Native lift and release can arrive in a single React batch.
      const source =
        pending.current?.state === state ? pending.current.point : null;
      const result = mapPointClick(state, source, point);
      switch (result.type) {
        case "apply":
          setSelected(null);
          onAction(result.action);
          return;
        case "select":
          setSelected(result.selected);
          return;
        case "deselect":
          setSelected(null);
          return;
        case "invalid":
          AccessibilityInfo.announceForAccessibility(
            illegalInput(result.reason),
          );
          setInvalidNonce((nonce) => nonce + 1);
          return;
      }
    },
    [enabled, onAction, setSelected, state],
  );

  const onCancelSelection = useCallback(() => setSelected(null), [setSelected]);

  return { selected, invalidNonce, onPointPress, onCancelSelection };
}
