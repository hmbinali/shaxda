import {
  completedJareLines,
  POINT_IDS,
  type GameState,
  type JareLine,
  type PlayerId,
  type PointId,
} from "@shaxda/game-engine";
import { BASE_EQUIPPED, usernameSchema } from "@shaxda/shared";
import { outcomeSchema } from "@shaxda/shared/api";
import { boardIdSchema, stoneIdSchema } from "@shaxda/shared/progression-view";
import type { z } from "zod";

/** Local result-screen data. The outcome and username both belong to the sharer. */
export type ResultShareInput = {
  state: GameState;
  seat: PlayerId;
  outcome: z.infer<typeof outcomeSchema>;
  username: string | null;
  equipped: { board: string; stones: string };
  rated?: boolean | null;
};

/** Only these fields enter the image recorder, even when the caller has a full room. */
export function readResultShareData({
  state,
  seat,
  outcome,
  username,
  equipped,
  rated,
}: ResultShareInput) {
  const pieces: Record<PlayerId, PointId[]> = { A: [], B: [] };
  const lines = new Set<JareLine>();
  for (const point of POINT_IDS) {
    const player = state.board[point];
    if (player === null) continue;
    pieces[player].push(point);
    for (const line of completedJareLines(state.board, point, player))
      lines.add(line);
  }
  return {
    pieces,
    jareLines: [...lines],
    seat,
    outcome: outcomeSchema.parse(outcome),
    username: usernameSchema.nullable().parse(username),
    equipped: {
      board: boardIdSchema.catch(BASE_EQUIPPED.board).parse(equipped.board),
      stones: stoneIdSchema.catch(BASE_EQUIPPED.stones).parse(equipped.stones),
    },
    rated: rated ?? null,
  };
}

export type ResultShareData = ReturnType<typeof readResultShareData>;
