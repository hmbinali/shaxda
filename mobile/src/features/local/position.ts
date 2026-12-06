import {
  applyAction,
  type GameAction,
  type GameState,
} from "@shaxda/game-engine";
import { classifyActionFeedback } from "../../../../web/src/lib/game/status";

export interface Position {
  state: GameState;
  lastAction: { action: GameAction; formedJare: boolean; nonce: number } | null;
}

export function advance(position: Position, action: GameAction): Position {
  const result = applyAction(position.state, action);
  if (!result.ok) return position;
  const cues = classifyActionFeedback(position.state, action, result.state);
  return {
    state: result.state,
    lastAction: {
      action,
      formedJare: cues.includes("jare"),
      nonce: (position.lastAction?.nonce ?? 0) + 1,
    },
  };
}
