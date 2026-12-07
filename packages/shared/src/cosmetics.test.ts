import { describe, expect, it } from "vitest";
import {
  BASE_EQUIPPED,
  COSMETIC_CATALOG,
  boardIdSchema,
  canEquipCosmetic,
  stoneIdSchema,
} from "./cosmetics";
import { levelFromDhibco } from "./progression";

// G1 §3.2, with the first Dhibco total at which each pair becomes available.
const rewards = [
  [0, "asal", "qori"],
  [10, "alwaax", "quruurux"],
  [25, "bacaad", "dhoobo"],
  [45, "sabuurad", "aleel"],
  [70, "dheri", "kuul"],
  [100, "dermo", "foox"],
  [140, "badweyn", "quraarad"],
  [190, "marmar", "luul"],
  [250, "habeen", "xiddig"],
  [320, "dahab", "dahab"],
] as const;

describe("board and stone catalog", () => {
  it("lists exactly one board and stone set per level in the equip enums", () => {
    const boards = rewards.map(([, board], index) => ({
      id: board,
      unlockLevel: index + 1,
    }));
    const stones = rewards.map(([, , stone], index) => ({
      id: stone,
      unlockLevel: index + 1,
    }));
    expect(COSMETIC_CATALOG).toEqual({ board: boards, stones });
    expect(boardIdSchema.options).toEqual(boards.map(({ id }) => id));
    expect(stoneIdSchema.options).toEqual(stones.map(({ id }) => id));
  });

  it.each(rewards)(
    "at %i Dhibco unlocks %s and %s",
    (dhibco, board, stones) => {
      const { level } = levelFromDhibco(dhibco);
      expect(canEquipCosmetic(level, "board", board)).toBe(true);
      expect(canEquipCosmetic(level, "stones", stones)).toBe(true);
      if (dhibco > 0) {
        const before = levelFromDhibco(dhibco - 1).level;
        expect(canEquipCosmetic(before, "board", board)).toBe(false);
        expect(canEquipCosmetic(before, "stones", stones)).toBe(false);
      }
    },
  );

  it("gives guests and level-one players only the base pair", () => {
    expect(BASE_EQUIPPED).toEqual({ board: "asal", stones: "qori" });
    for (const level of [null, undefined, 1]) {
      for (const [, board, stones] of rewards) {
        expect(canEquipCosmetic(level, "board", board)).toBe(
          board === BASE_EQUIPPED.board,
        );
        expect(canEquipCosmetic(level, "stones", stones)).toBe(
          stones === BASE_EQUIPPED.stones,
        );
      }
    }
  });

  it("allows previously unlocked boards and stones to be chosen independently", () => {
    expect(canEquipCosmetic(4, "board", "alwaax")).toBe(true);
    expect(canEquipCosmetic(4, "stones", "aleel")).toBe(true);
    expect(canEquipCosmetic(4, "board", "sabuurad")).toBe(true);
    expect(canEquipCosmetic(4, "stones", "qori")).toBe(true);
  });

  it.each([
    ["board", boardIdSchema, "qori"],
    ["stones", stoneIdSchema, "asal"],
  ] as const)(
    "rejects unknown and wrong-category %s ids even at level ten",
    (kind, schema, otherId) => {
      for (const id of [otherId, "Dahab", "missing", "", null, 10]) {
        expect(schema.safeParse(id).success).toBe(false);
        expect(canEquipCosmetic(10, kind, id)).toBe(false);
      }
    },
  );

  it.each([0, -1, 2.5, 11, NaN, Infinity])(
    "keeps only the base pair available for invalid level %s",
    (level) => {
      expect(canEquipCosmetic(level, "board", "asal")).toBe(true);
      expect(canEquipCosmetic(level, "stones", "qori")).toBe(true);
      expect(canEquipCosmetic(level, "board", "alwaax")).toBe(false);
      expect(canEquipCosmetic(level, "stones", "quruurux")).toBe(false);
    },
  );
});
