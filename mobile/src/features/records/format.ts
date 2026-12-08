import type { History } from "./client";
import { formatSomaliDate, siteContent } from "@shaxda/i18n";

type Result = NonNullable<History["summary"]>["recent"][number];

const copy = siteContent.so.pages.history;
export function formatMatchDate(timestamp: number): string {
  return formatSomaliDate(timestamp);
}

export function formatMatchDateTime(timestamp: number): string {
  return formatSomaliDate(timestamp, { time: true });
}

/** The phone's own time zone, for a time shown without a "(UTC)" label. */
export function formatLocalDateTime(timestamp: number): string {
  return formatSomaliDate(timestamp, { time: true, timeZone: "local" });
}

export function formatDuration(milliseconds: number): string {
  const seconds = Math.floor(milliseconds / 1_000);
  const hours = Math.floor(seconds / 3_600);
  const minutes = Math.floor((seconds % 3_600) / 60);
  const units = copy.durationUnits;
  if (hours > 0) return `${hours} ${units.hours} ${minutes} ${units.minutes}`;
  if (minutes > 0) {
    return `${minutes} ${units.minutes} ${seconds % 60} ${units.seconds}`;
  }
  return `${seconds} ${units.seconds}`;
}

export function computeStreak(results: readonly Result[]) {
  const result = results[0];
  if (!result) return null;
  const end = results.findIndex((next) => next !== result);
  const length = end < 0 ? results.length : end;
  return { result, length, capped: length === 20 };
}
