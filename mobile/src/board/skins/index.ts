import type { BoardId, StoneId } from "@shaxda/shared/progression-view";
import { aleel } from "./aleel";
import { alwaax } from "./alwaax";
import { asal } from "./asal";
import { dahabStones } from "./dahabStones";
import { dhoobo } from "./dhoobo";
import { foox } from "./foox";
import { kuul } from "./kuul";
import { luul } from "./luul";
import { bacaad } from "./bacaad";
import { badweyn } from "./badweyn";
import { dahab } from "./dahab";
import { dermo } from "./dermo";
import { dheri } from "./dheri";
import { habeen } from "./habeen";
import { marmar } from "./marmar";
import { qori } from "./qori";
import { quraarad } from "./quraarad";
import { quruurux } from "./quruurux";
import { sabuurad } from "./sabuurad";
import type { BoardSkin, StoneSkin } from "./types";
import { xiddig } from "./xiddig";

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
export const stoneSkins: Record<StoneId, StoneSkin> = {
  qori,
  quruurux,
  dhoobo,
  aleel,
  kuul,
  foox,
  quraarad,
  luul,
  xiddig,
  dahab: dahabStones,
};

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
