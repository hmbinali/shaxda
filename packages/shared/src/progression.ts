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

const DAY_MS = 86_400_000;
const EAT_OFFSET_MS = 3 * 60 * 60 * 1000;

function eatMidnight(year: number, month: number, day: number): number {
  // Date.UTC treats years 0–99 as 1900–1999.
  if (year >= 0 && year < 100) {
    const date = new Date(0);
    return date.setUTCFullYear(year, month, day) - EAT_OFFSET_MS;
  }
  return Date.UTC(year, month, day) - EAT_OFFSET_MS;
}

export function periodRange(
  kind: "day" | "week" | "month",
  nowMs: number,
): { startMs: number; endMs: number } {
  const shifted = new Date(nowMs + EAT_OFFSET_MS);
  const year = shifted.getUTCFullYear();
  const month = shifted.getUTCMonth();
  const day = shifted.getUTCDate();

  if (kind === "month") {
    return {
      startMs: eatMidnight(year, month, 1),
      endMs: eatMidnight(year, month + 1, 1),
    };
  }
  if (kind === "week") {
    const daysSinceMonday = (shifted.getUTCDay() + 6) % 7;
    const startMs = eatMidnight(year, month, day - daysSinceMonday);
    return { startMs, endMs: startMs + 7 * DAY_MS };
  }
  const startMs = eatMidnight(year, month, day);
  return { startMs, endMs: startMs + DAY_MS };
}
