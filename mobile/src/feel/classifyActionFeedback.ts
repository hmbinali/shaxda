import {
  completesJare,
  type GameAction,
  type GameState,
} from "@shaxda/game-engine";
import type { SoundEvent } from "./soundEvents";

// Keep the web's accepted-action vocabulary, including first advantage on
// placement. Reaching initial removal alone does not mean a jare was formed.
export function classifyActionFeedback(
  before: GameState,
  action: GameAction,
  after: GameState,
): readonly SoundEvent[] {
  switch (action.type) {
    case "place":
      return before.phase === "placement" &&
        before.firstAdvantage === null &&
        after.firstAdvantage === action.player &&
        completesJare(after.board, action.point, action.player)
        ? ["place", "jare"]
        : ["place"];
    case "move":
      return after.phase === "capture" &&
        after.pendingCapture?.player === action.player
        ? ["move", "jare"]
        : ["move"];
    case "removeInitial":
      return ["capture"];
    case "capture":
      return after.phase === "gameOver" && after.winner !== null
        ? ["capture", "win"]
        : ["capture"];
    case "resign":
      return after.winner === null ? [] : ["win"];
  }
}
