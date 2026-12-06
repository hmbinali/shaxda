import { incrementCounters } from "@shaxda/db/counters";
import {
  utcDay,
  type OnlineCounterName,
} from "@shaxda/shared/analytics/events";
import type { OnlineCounterEnv } from "./online-counters";

// The two wait buckets can have the same name. Each occurrence adds one.
export async function countQueueTransition(
  env: OnlineCounterEnv,
  names: OnlineCounterName[],
  now: number,
): Promise<void> {
  if (env.ANALYTICS_ENABLED !== "true") return;
  try {
    if (!env.DB) throw new Error("missing DB");
    await incrementCounters(env.DB, names, utcDay(now), now);
  } catch {
    console.warn("queueCounterFailed");
  }
}
