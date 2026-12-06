import { describe, expect, it } from "vitest";
import { nextWindowAt, selectPair, waitCounter } from "./queue-policy";

const player = (userId: string, joinedAt: number, rating: number) => ({
  userId,
  joinedAt,
  rating,
});

describe("P15", () => {
  for (const [wait, gap] of [
    [30_000, 100],
    [60_000, 200],
    [90_000, 300],
    [120_000, 400],
  ] as const) {
    it(`uses the younger waiter's inclusive rating window up to ${wait} ms`, () => {
      const a = player("a", -600_000, 1000);
      const b = player("b", 0, 1000 + gap);
      expect(selectPair([b, a], wait - 1)).toEqual([a, b]);
      b.rating += 0.001;
      expect(selectPair([a, b], wait - 1)).toBeUndefined();
      expect(selectPair([a, b], wait)).toEqual([a, b]);
      expect(nextWindowAt(0, wait - 1)).toBe(wait);
    });
  }
  it("orders candidates by later entry, then gap, then sorted ids; older entry takes A", () => {
    const a = player("a", 10, 1100),
      b = player("b", 10, 1101),
      c = player("c", 5, 1099),
      d = player("d", 11, 1100);
    expect(selectPair([d, c, b, a], 11)).toEqual([a, b]);
    expect(selectPair([c, d, a], 11)).toEqual([c, a]);
    expect(selectPair([c, b, d], 11)).toEqual([c, b]);
    expect(selectPair([c, { ...c }], 11)).toBeUndefined();
    expect(nextWindowAt(10, 120_010)).toBeUndefined();
  });
  it("counts each wait in exactly one half-open bucket", () => {
    const bounds = [10, 20, 30, 60, 90, 120, 180, 300];
    for (const [i, bound] of bounds.entries()) {
      expect(waitCounter(bound * 1000 - 1)).toBe(`queue_wait_lt${bound}s`);
      expect(waitCounter(bound * 1000)).toBe(
        bounds[i + 1] ? `queue_wait_lt${bounds[i + 1]}s` : "queue_wait_ge300s",
      );
    }
  });
});
