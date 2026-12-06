import {
  completesJare,
  type GameAction,
  type GameState,
  type PlayerId,
} from "@shaxda/game-engine";
import type { ServerMessage } from "@shaxda/shared";
import type { BoardProps } from "@/board";
import type { Connection } from "@/net/roomSocket";
import { inferOpponentAction } from "../../../../web/src/lib/online/inferAction";

type Frame<T> = Extract<ServerMessage, { type: T }>;
export interface RoomState {
  connection: Connection;
  seat: PlayerId | null;
  state: GameState | null;
  presence: Frame<"presence"> | null;
  status: Frame<"matchStatus"> | null;
  rematch: Frame<"rematchStatus"> | null;
  end: Frame<"matchEnded"> | null;
  lastAction: BoardProps["lastAction"];
  nonce: number;
  error: string | null;
  disabled: boolean;
  outdated: boolean;
}
export const emptyRoom: RoomState = {
  connection: "connecting",
  seat: null,
  state: null,
  presence: null,
  status: null,
  rematch: null,
  end: null,
  lastAction: null,
  nonce: 0,
  error: null,
  disabled: false,
  outdated: false,
};

export function receive(
  room: RoomState,
  event:
    | ServerMessage
    | { type: "connection"; value: Connection }
    | { type: "failure"; code: string },
): RoomState {
  switch (event.type) {
    case "connection":
      if (event.value === "connecting" || event.value === "reconnecting")
        return {
          ...emptyRoom,
          disabled: room.disabled,
          outdated: room.outdated,
          connection: event.value,
        };
      return { ...room, connection: event.value };
    case "joined":
      return { ...room, seat: event.slot };
    case "presence":
      return { ...room, presence: event };
    case "matchStatus":
      return { ...room, status: event };
    case "matchEnded":
      return { ...room, end: event };
    case "rematchStatus":
      if (room.rematch && room.rematch.matchNumber !== event.matchNumber)
        return {
          ...room,
          rematch: event,
          state: null,
          lastAction: null,
          status: null,
          end: null,
          error: null,
        };
      return { ...room, rematch: event };
    case "error":
    case "failure":
      return {
        ...room,
        error: event.code,
        disabled: room.disabled || event.code === "ratedPlayDisabled",
        outdated: room.outdated || event.code === "disclosureOutdated",
      };
    case "state": {
      // Either seat may resign, including when the other player is acting.
      const resignation: GameAction[] | undefined =
        event.state.endReason === "resignation" && event.state.winner
          ? [{ type: "resign", player: event.state.winner === "A" ? "B" : "A" }]
          : undefined;
      const action =
        room.state && inferOpponentAction(room.state, event.state, resignation);
      const formedJare =
        !!action &&
        ((action.type === "move" && event.state.phase === "capture") ||
          (action.type === "place" &&
            room.state?.firstAdvantage === null &&
            event.state.firstAdvantage === action.player &&
            completesJare(event.state.board, action.point, action.player)));
      return {
        ...room,
        state: event.state,
        nonce: room.nonce + 1,
        lastAction: action
          ? { action, formedJare, nonce: room.nonce + 1 }
          : null,
        error: null,
      };
    }
    default:
      return room;
  }
}
