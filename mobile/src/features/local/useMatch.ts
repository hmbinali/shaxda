import {
  createInitialState,
  type GameAction,
  type GameState,
} from "@shaxda/game-engine";
import { useCallback, useRef, useState } from "react";
import { advance, type Position } from "./position";

export function useMatch(
  initial: GameState,
  persist?: (state: GameState) => void,
) {
  const [position, setPosition] = useState<Position>({
    state: initial,
    lastAction: null,
  });
  const current = useRef(position);
  const commit = useCallback(
    (next: Position) => {
      current.current = next;
      setPosition(next);
      persist?.(next.state);
    },
    [persist],
  );
  const play = useCallback(
    (action: GameAction) => {
      // A late AI reply or a double tap may belong to an earlier position.
      if (current.current !== position) return;
      const next = advance(position, action);
      if (next !== position) commit(next);
    },
    [position, commit],
  );
  const restart = () =>
    commit({ state: createInitialState("A"), lastAction: null });
  return { position, play, restart };
}
