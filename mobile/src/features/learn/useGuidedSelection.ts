import type { PointInteractionInvalidReason } from "@shaxda/board";
import type { GameState, PointId } from "@shaxda/game-engine";
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { interpretTap, type PlayAction } from "./lessonEngine";

/**
 * Tap-to-action for a lesson step. It works like `useBoardSelection`, but it
 * applies only the actions the step accepts and reports the other taps.
 */
export function useGuidedSelection(
  state: GameState,
  options: {
    accepted: readonly PlayAction[];
    enabled: boolean;
    onAction: (action: PlayAction) => void;
    /** A tap the rules allow but the step does not teach. */
    onOffScript: () => void;
    /** A tap the rules forbid. */
    onInvalid: (reason: PointInteractionInvalidReason) => void;
  },
) {
  const { accepted, enabled, onAction, onOffScript, onInvalid } = options;
  // A selection belongs to the position it was made in.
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

  const onPointPress = useCallback(
    (point: PointId) => {
      if (!enabled) return;
      // A drag reports its lift and its release in a single React batch.
      const source =
        pending.current?.state === state ? pending.current.point : null;
      const result = interpretTap(state, accepted, source, point);
      switch (result.type) {
        case "apply":
          setSelected(null);
          onAction(result.action);
          return;
        case "select":
          setSelected(result.point);
          return;
        case "deselect":
          setSelected(null);
          return;
        case "offScript":
          onOffScript();
          return;
        case "invalid":
          onInvalid(result.reason);
          return;
      }
    },
    [accepted, enabled, onAction, onInvalid, onOffScript, setSelected, state],
  );
  const onCancelSelection = useCallback(() => setSelected(null), [setSelected]);
  return { selected, onPointPress, onCancelSelection };
}
