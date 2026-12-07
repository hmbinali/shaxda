import type { PlayerId } from "@shaxda/game-engine";
import type { BoardId, StoneId } from "@shaxda/shared/progression-view";
import type { ComponentType } from "react";

/**
 * A board's materials: frame, surface, lines and empty sockets. The board
 * draws the surface inside a group scaled to the 100-unit viewBox of
 * `@shaxda/board`, under every stone and cue. A surface takes no props, so it
 * never redraws during play, and it is the same from either seat.
 */
export type BoardSkin = { id: BoardId; Surface: ComponentType };

/** One stone centred on (cx, cy) in canvas pixels, `scale` pixels per unit. */
export type StoneProps = {
  cx: number;
  cy: number;
  scale: number;
  player: PlayerId;
  lifted?: boolean;
};

/**
 * A stone set. Every set keeps the shared cue language (G1 §2 item 8): seat
 * B's light stone carries a dot and seat A's dark stone a ring.
 */
export type StoneSkin = { id: StoneId; Stone: ComponentType<StoneProps> };
