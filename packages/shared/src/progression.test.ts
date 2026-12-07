import { describe, expect, it } from "vitest";
import {
  EXPERT_RATING,
  LEVEL_THRESHOLDS,
  POINTS,
  PROGRESSION_V,
  dhibcoFromRecord,
  levelFromDhibco,
  periodRange,
  titleFromRating,
} from "@shaxda/shared/progression";

describe("progression v1", () => {
  const thresholds = [0, 10, 25, 45, 70, 100, 140, 190, 250, 320];

  it("pins the version and its rules", () => {
    expect(PROGRESSION_V).toBe(1);
    expect(POINTS).toEqual({ win: 3, draw: 2, loss: 1 });
    expect(LEVEL_THRESHOLDS).toEqual(thresholds);
    expect(EXPERT_RATING).toBe(1600);
  });

  it.each([
    [0, 0, 0, 0],
    [4, 2, 1, 17],
    [1, 3, 5, 14],
  ])(
    "%i wins, %i draws, %i losses earn %i Dhibco",
    (wins, draws, losses, points) => {
      expect(dhibcoFromRecord({ wins, draws, losses })).toBe(points);
    },
  );

  it.each([-1, 0.5, NaN, Infinity])(
    "rejects %s as a count or Dhibco total",
    (invalid) => {
      for (const field of ["wins", "draws", "losses"] as const) {
        const record = { wins: 0, draws: 0, losses: 0 };
        record[field] = invalid;
        expect(() => dhibcoFromRecord(record)).toThrow(RangeError);
      }
      expect(() => levelFromDhibco(invalid)).toThrow(RangeError);
    },
  );

  it.each(
    thresholds.map((threshold, index) => ({ threshold, level: index + 1 })),
  )("reaches Heerka $level at $threshold Dhibco", ({ level, threshold }) => {
    if (threshold === 0) {
      expect(() => levelFromDhibco(-1)).toThrow(RangeError);
    } else {
      expect(levelFromDhibco(threshold - 1)).toEqual({
        level: level - 1,
        nextAt: threshold,
      });
    }
    expect(levelFromDhibco(threshold)).toEqual({
      level,
      nextAt: thresholds[level] ?? null,
    });
  });

  it("stays at Heerka 10 above the final threshold", () => {
    expect(levelFromDhibco(321)).toEqual({ level: 10, nextAt: null });
  });

  it("gives Bilow to a player with no rating", () => {
    expect(titleFromRating(null)).toBe("bilow");
  });

  it.each([
    [1599.99, false, "tartame"],
    [1600, false, "xeeldheere"],
    [1599.99, true, "bilow"],
    [1600, true, "bilow"],
  ] as const)(
    "rating %f with provisional %s gives %s",
    (rating, provisional, expected) => {
      expect(titleFromRating({ rating, provisional })).toBe(expected);
    },
  );
});

describe("EAT periods", () => {
  it.each([
    ["day", "2028-02-28", "2028-02-29", "2028-03-01"],
    ["week", "2028-02-21", "2028-02-28", "2028-03-06"],
    ["month", "2027-02-01", "2027-03-01", "2027-04-01"],
    ["month", "2028-01-01", "2028-02-01", "2028-03-01"],
    ["month", "2028-02-01", "2028-03-01", "2028-04-01"],
    ["month", "2028-04-01", "2028-05-01", "2028-06-01"],
    ["month", "2028-12-01", "2029-01-01", "2029-02-01"],
    ["month", "0099-12-01", "0100-01-01", "0100-02-01"],
  ] as const)(
    "%s periods meet at EAT midnight (%s → %s → %s)",
    (kind, previous, boundary, next) => {
      const midnight = (date: string) => Date.parse(date + "T00:00:00+03:00");
      const boundaryMs = midnight(boundary);
      expect(periodRange(kind, boundaryMs - 1)).toEqual({
        startMs: midnight(previous),
        endMs: boundaryMs,
      });
      expect(periodRange(kind, boundaryMs)).toEqual({
        startMs: boundaryMs,
        endMs: midnight(next),
      });
    },
  );

  it("counts Sunday 22:00 UTC in the new EAT week", () => {
    expect(periodRange("week", Date.parse("2028-02-27T22:00:00Z"))).toEqual({
      startMs: Date.parse("2028-02-27T21:00:00Z"),
      endMs: Date.parse("2028-03-05T21:00:00Z"),
    });
  });

  it.each([
    ["day", "2028-05-02"],
    ["week", "2028-05-08"],
    ["month", "2028-06-01"],
  ] as const)(
    "keeps the same %s across UTC midnight (03:00 EAT)",
    (kind, end) => {
      // May 1 is a Monday, so all three periods started at the same EAT midnight.
      const expected = {
        startMs: Date.parse("2028-05-01T00:00:00+03:00"),
        endMs: Date.parse(end + "T00:00:00+03:00"),
      };
      const utcMidnight = Date.parse("2028-05-01T00:00:00Z");
      expect(periodRange(kind, utcMidnight - 1)).toEqual(expected);
      expect(periodRange(kind, utcMidnight)).toEqual(expected);
    },
  );
});
