import * as stats from "@shaxda/shared/stats";
import { processPendingRatings } from "@shaxda/db/rating";
import {
  STATS_BACKFILL_JOB,
  runNightlyStatsBackfill,
  FINALIZE_DELETION_JOB,
  RELEASE_USERNAME_JOB,
  runAccountDeletionJob,
  AUTH_PURGE_JOB,
  runAuthPurgeJob,
} from "@shaxda/db";
import { ANALYTICS_JOB_NAME, runAnalyticsNightly } from "@shaxda/db/analytics";
import { UTC_DAY_MS } from "@shaxda/shared/analytics/events";
import { logAppleOutcome, revokeAppleToken } from "../lib/server/auth/apple";

type Environment = Pick<
  App.Platform["env"],
  | "DB"
  | "BETTER_AUTH_SECRET"
  | "APPLE_CLIENT_SECRET"
  | "APPLE_NATIVE_CLIENT_SECRET"
>;
type JobState = {
  name: string;
  last_success_at: number | null;
};

interface ScheduledJob {
  name: string;
  testCron: string;
  due(time: number, state: JobState | undefined): boolean;
  run(env: Environment, now: number): Promise<void>;
}

const NIGHTLY_START_MS = 15 * 60_000;

function nightlyDue(time: number, state: JobState | undefined) {
  const start = time - (time % UTC_DAY_MS) + NIGHTLY_START_MS;
  return time >= start && (state?.last_success_at ?? -1) < start;
}

export const jobs: readonly ScheduledJob[] = [
  {
    name: ANALYTICS_JOB_NAME,
    testCron: "15 0 * * *",
    due: nightlyDue,
    run: (env, now) => runAnalyticsNightly(env.DB, now),
  },
  {
    name: STATS_BACKFILL_JOB,
    testCron: "15 0 * * *",
    due: nightlyDue,
    run: (env) => runNightlyStatsBackfill(env.DB, stats),
  },
  ...([FINALIZE_DELETION_JOB, RELEASE_USERNAME_JOB] as const).map(
    (name, index) => ({
      name,
      testCron: `${16 + index} 0 * * *`,
      due: nightlyDue,
      run: (env: Environment, now: number) =>
        runAccountDeletionJob(
          env.DB,
          name,
          now,
          undefined,
          name === FINALIZE_DELETION_JOB
            ? (userId) => revokeApple(env, userId)
            : undefined,
        ),
    }),
  ),
  {
    name: AUTH_PURGE_JOB,
    testCron: "18 0 * * *",
    due: nightlyDue,
    run: (env, now) => runAuthPurgeJob(env.DB, now),
  },
];

// A3 §3.5 amendment: revoke the Apple refresh token before the finalize
// batch deletes it. An account without one is covered by the manual-revoke
// line on the deletion screens.
async function revokeApple(env: Environment, userId: string) {
  const { results } = await env.DB.prepare(
    "SELECT refresh_token FROM account WHERE user_id = ?1 AND provider_id = 'apple'",
  )
    .bind(userId)
    .all<{ refresh_token: string | null }>();
  for (const { refresh_token } of results) {
    if (refresh_token)
      logAppleOutcome(await revokeAppleToken(env, refresh_token));
  }
}

export function scheduled(
  controller: { cron: string; scheduledTime: number },
  env: Environment,
  ctx: { waitUntil(promise: Promise<unknown>): void },
): void {
  const now = controller.scheduledTime;
  if (controller.cron === "* * * * *") {
    ctx.waitUntil(processPendingRatings(env.DB));
  }
  const eligible = jobs.filter(
    (job) => controller.cron === job.testCron || job.due(now, undefined),
  );
  if (eligible.length === 0) return;

  ctx.waitUntil(dispatch(eligible, controller.cron, env, now));
}

async function dispatch(
  eligible: ScheduledJob[],
  cron: string,
  env: Environment,
  now: number,
): Promise<void> {
  const { results } = await env.DB.prepare(
    `SELECT name, last_success_at FROM job_state WHERE name IN (${eligible.map(() => "?").join(", ")})`,
  )
    .bind(...eligible.map(({ name }) => name))
    .all<JobState>();
  const states = new Map<string, JobState>(
    results.map((state: JobState) => [state.name, state] as const),
  );

  const outcomes = await Promise.allSettled(
    eligible
      .filter(
        (job) => cron === job.testCron || job.due(now, states.get(job.name)),
      )
      .map((job) => job.run(env, now)),
  );
  if (outcomes.some((outcome) => outcome.status === "rejected")) {
    // Errors from leased work are recorded with a code. Keep uncaught D1
    // error messages, which may contain query arguments, out of Worker logs.
    throw new Error("Scheduled job failed.");
  }
}
