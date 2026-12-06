import { mapPointClick } from "@shaxda/board";
import type { GameAction, GameState, PointId } from "@shaxda/game-engine";
import { useCallback, useState } from "react";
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
  const setSelected = useCallback(
    (point: PointId | null) =>
      setSelection(point === null ? null : { state, point }),
    [state],
  );
  const [invalidNonce, setInvalidNonce] = useState(0);

  const onPointPress = useCallback(
    (point: PointId) => {
      if (!enabled) return;
      const result = mapPointClick(state, selected, point);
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
          setInvalidNonce((nonce) => nonce + 1);
          return;
      }
    },
    [enabled, onAction, selected, setSelected, state],
  );

  const onCancelSelection = useCallback(() => setSelection(null), []);

  return { selected, invalidNonce, onPointPress, onCancelSelection };
}
