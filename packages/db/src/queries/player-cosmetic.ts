import type { D1Database } from "@cloudflare/workers-types";
import {
  BASE_EQUIPPED,
  COSMETIC_CATALOG,
  canEquipCosmetic,
} from "@shaxda/shared";
import type { Equipped } from "@shaxda/shared/progression-view";

export const READ_EQUIPPED_SQL = `
  SELECT board_id AS board, stone_id AS stones
  FROM player_cosmetic WHERE user_id = ?`;

export const UPSERT_EQUIPPED_SQL = `
  INSERT INTO player_cosmetic (user_id, board_id, stone_id, updated_at)
  VALUES (?, ?, ?, ?)
  ON CONFLICT (user_id) DO UPDATE SET
    board_id = excluded.board_id,
    stone_id = excluded.stone_id,
    updated_at = excluded.updated_at
  WHERE player_cosmetic.board_id <> excluded.board_id
     OR player_cosmetic.stone_id <> excluded.stone_id`;

/** Use the level derived from the current rated record. A correction never changes the saved choice. */
export async function readEquippedCosmetics(
  db: D1Database,
  userId: string,
  level: number,
): Promise<Equipped> {
  const saved = await db
    .prepare(READ_EQUIPPED_SQL)
    .bind(userId)
    .first<Equipped>();
  if (!saved) return { ...BASE_EQUIPPED };
  return {
    board: canEquipCosmetic(level, "board", saved.board)
      ? saved.board
      : (COSMETIC_CATALOG.board[level - 1]?.id ?? BASE_EQUIPPED.board),
    stones: canEquipCosmetic(level, "stones", saved.stones)
      ? saved.stones
      : (COSMETIC_CATALOG.stones[level - 1]?.id ?? BASE_EQUIPPED.stones),
  };
}

/** The equip route supplies the verified owner and an unlocked pair. */
export async function upsertEquippedCosmetics(
  db: D1Database,
  userId: string,
  equipped: Equipped,
  updatedAt: number,
): Promise<void> {
  await db
    .prepare(UPSERT_EQUIPPED_SQL)
    .bind(userId, equipped.board, equipped.stones, updatedAt)
    .run();
}
