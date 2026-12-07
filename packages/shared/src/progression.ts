export const PROGRESSION_V = 1;
export const POINTS = { win: 3, draw: 2, loss: 1 } as const;
export const LEVEL_THRESHOLDS = [
  0, 10, 25, 45, 70, 100, 140, 190, 250, 320,
] as const;
export const EXPERT_RATING = 1600;

function assertNonnegativeInteger(value: number): void {
  if (!Number.isInteger(value) || value < 0) {
    throw new RangeError("Expected a nonnegative integer");
  }
}

export function dhibcoFromRecord(r: {
  wins: number;
  draws: number;
  losses: number;
}): number {
  assertNonnegativeInteger(r.wins);
  assertNonnegativeInteger(r.draws);
  assertNonnegativeInteger(r.losses);
  return POINTS.win * r.wins + POINTS.draw * r.draws + POINTS.loss * r.losses;
}

export function levelFromDhibco(dhibco: number): {
  level: number;
  nextAt: number | null;
} {
  assertNonnegativeInteger(dhibco);
  for (const [index, threshold] of LEVEL_THRESHOLDS.entries()) {
    if (dhibco < threshold) return { level: index, nextAt: threshold };
  }
  return { level: LEVEL_THRESHOLDS.length, nextAt: null };
}

export type Title = "bilow" | "tartame" | "xeeldheere";

export function titleFromRating(
  r: { rating: number; provisional: boolean } | null,
): Title {
  if (r === null || r.provisional) return "bilow";
  return r.rating >= EXPERT_RATING ? "xeeldheere" : "tartame";
}

export { periodRange } from "./period-range";
