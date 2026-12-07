import type { BoardId, StoneId } from "@shaxda/shared/progression-view";
import { alwaax } from "./alwaax";
import { asal } from "./asal";
import { qori } from "./qori";
import type { BoardSkin, StoneSkin } from "./types";

export type { BoardSkin, StoneProps, StoneSkin } from "./types";

/** The skins drawn so far. G1b.6 and G1b.7 add the rest of the catalog. */
export const boardSkins: Partial<Record<BoardId, BoardSkin>> = { asal, alwaax };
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
