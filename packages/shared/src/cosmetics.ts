import { BOARD_IDS, STONE_IDS } from "./progression-view";

export {
  boardIdSchema,
  stoneIdSchema,
  type BoardId,
  type StoneId,
} from "./progression-view";

// The frozen progression view lists each kind of cosmetic in unlock order.
function catalogEntries<Id extends string>(ids: readonly Id[]) {
  return Object.freeze(
    ids.map((id, index) => ({ id, unlockLevel: index + 1 }) as const),
  );
}

export const COSMETIC_CATALOG = {
  board: catalogEntries(BOARD_IDS),
  stones: catalogEntries(STONE_IDS),
} as const;

export const BASE_EQUIPPED = {
  board: BOARD_IDS[0],
  stones: STONE_IDS[0],
} as const;

/** A guest has no level. Only the base cosmetics are available without a valid level. */
export function canEquipCosmetic(
  level: number | null | undefined,
  kind: keyof typeof COSMETIC_CATALOG,
  id: unknown,
): boolean {
  const items = COSMETIC_CATALOG[kind];
  const item = items.find((candidate) => candidate.id === id);
  if (!item) return false;
  if (item.unlockLevel === 1) return true;
  return (
    level != null &&
    Number.isInteger(level) &&
    level >= item.unlockLevel &&
    level <= items.length
  );
}
