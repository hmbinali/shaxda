import {
  onlineCounterNameSchema,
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
    const statement = env.DB.prepare(
      "INSERT INTO event_daily (day,event,count,updated_at) VALUES (?1,?2,1,?3) ON CONFLICT(day,event) DO UPDATE SET count=count+1,updated_at=excluded.updated_at",
    );
    await env.DB.batch(
      names.map((name) =>
        statement.bind(utcDay(now), onlineCounterNameSchema.parse(name), now),
      ),
    );
  } catch {
    console.warn("queueCounterFailed");
  }
}
