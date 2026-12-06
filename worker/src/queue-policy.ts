import type { OnlineCounterName } from "@shaxda/shared/analytics/events";

export interface Candidate {
  userId: string;
  rating: number;
  joinedAt: number;
}

const thresholds = [30_000, 60_000, 90_000, 120_000];

export function nextWindowAt(
  joinedAt: number,
  now: number,
): number | undefined {
  const threshold = thresholds.find((ms) => joinedAt + ms > now);
  return threshold === undefined ? undefined : joinedAt + threshold;
}

function ratingWindow(wait: number): number {
  const index = thresholds.findIndex((ms) => wait < ms);
  return index < 0 ? Infinity : (index + 1) * 100;
}

function compareIds(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

// Traverse in sorted id order so equal priority and gap retain the canonical pair.
export function selectPair<T extends Candidate>(
  waiting: T[],
  now: number,
): [T, T] | undefined {
  const ordered = [...waiting].sort((a, b) => compareIds(a.userId, b.userId));
  let best: [T, T] | undefined;
  let bestTime = Infinity;
  let bestGap = Infinity;
  for (const [index, a] of ordered.entries()) {
    for (let j = index + 1; j < ordered.length; j++) {
      const b = ordered[j]!;
      const time = Math.max(a.joinedAt, b.joinedAt);
      const gap = Math.abs(a.rating - b.rating);
      if (a.userId === b.userId || gap > ratingWindow(now - time)) continue;
      if (time > bestTime || (time === bestTime && gap >= bestGap)) continue;
      bestTime = time;
      bestGap = gap;
      best = a.joinedAt <= b.joinedAt ? [a, b] : [b, a];
    }
  }
  return best;
}

export function waitCounter(wait: number): OnlineCounterName {
  const bounds = [10, 20, 30, 60, 90, 120, 180, 300] as const;
  const upper = bounds.find((seconds) => wait < seconds * 1000);
  return upper === undefined ? "queue_wait_ge300s" : `queue_wait_lt${upper}s`;
}
