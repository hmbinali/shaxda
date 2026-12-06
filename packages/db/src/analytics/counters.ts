import type { D1Database } from "@cloudflare/workers-types";
import {
  onlineCounterNameSchema,
  type OnlineCounterName,
} from "@shaxda/shared/analytics/events";
import { incrementDailyEvent, prepareDailyIncrement } from "./increment";

export async function incrementCounter(
  db: D1Database,
  name: OnlineCounterName,
  day: string,
  now: number,
): Promise<void> {
  await incrementDailyEvent(db, onlineCounterNameSchema.parse(name), day, now);
}

export async function incrementCounters(
  db: D1Database,
  names: readonly OnlineCounterName[],
  day: string,
  now: number,
): Promise<void> {
  if (!names.length) return;
  const statement = prepareDailyIncrement(db);
  await db.batch(
    names.map((name) =>
      statement.bind(day, onlineCounterNameSchema.parse(name), now),
    ),
  );
}
