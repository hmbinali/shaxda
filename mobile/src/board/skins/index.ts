import type { BoardId, StoneId } from "@shaxda/shared/progression-view";
import { alwaax } from "./alwaax";
import { asal } from "./asal";
import { bacaad } from "./bacaad";
import { badweyn } from "./badweyn";
import { dahab } from "./dahab";
import { dermo } from "./dermo";
import { dheri } from "./dheri";
import { habeen } from "./habeen";
import { marmar } from "./marmar";
import { qori } from "./qori";
import { sabuurad } from "./sabuurad";
import type { BoardSkin, StoneSkin } from "./types";

export type { BoardSkin, StoneProps, StoneSkin } from "./types";

export const boardSkins: Record<BoardId, BoardSkin> = {
  asal,
  alwaax,
  bacaad,
  sabuurad,
  dheri,
  dermo,
  badweyn,
  marmar,
  habeen,
  dahab,
};
export const stoneSkins: Partial<Record<StoneId, StoneSkin>> = { qori };

/**
 * The skins for a saved pair. A guest, or an id this build cannot draw yet,
 * gets Asal and Qori: a newer server never leaves the board blank.
 */
export function resolveSkins(skin?: { board: BoardId; stones: StoneId }) {
  return {
    board: (skin && boardSkins[skin.board]) || asal,
    stones: (skin && stoneSkins[skin.stones]) || qori,
  };
}
