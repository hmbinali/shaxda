const DAY_MS = 86_400_000;
const EAT_OFFSET_MS = 3 * 60 * 60 * 1000;

function eatMidnight(year: number, month: number, day: number): number {
  // Start at UTC midnight. setUTCFullYear also preserves years 0–99.
  return new Date(0).setUTCFullYear(year, month, day) - EAT_OFFSET_MS;
}

/** Half-open EAT period [startMs, endMs) containing the given instant. */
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
