import type { D1Database } from "@cloudflare/workers-types";
import {
  acquireJobLease,
  fencedJobBatch,
  JobLeaseLost,
  recordJobError,
  releaseJobLease,
} from "./lease";

export const AUTH_PURGE_JOB = "auth.purge";

export interface AuthPurgeLimits {
  /** Rows deleted per table in one statement. */
  batch: number;
  /** Fenced batches per run. Unfinished work resumes on the next tick. */
  maxBatches: number;
}

const DEFAULT_LIMITS: AuthPurgeLimits = { batch: 500, maxBatches: 20 };

// Better Auth deletes an expired session only when its token comes back, and
// an abandoned sign-in leaves its verification row. Both tables store
// `expires_at` in milliseconds and index it (migration 0014), so each delete
// walks the index instead of the table.
export const PURGE_SQL = (table: "session" | "verification") =>
  `DELETE FROM ${table} WHERE rowid IN (
     SELECT rowid FROM ${table} WHERE expires_at < ?1 ORDER BY expires_at LIMIT ?2)`;

export async function runAuthPurgeJob(
  db: D1Database,
  now: number,
  clock: () => number = Date.now,
  limits: AuthPurgeLimits = DEFAULT_LIMITS,
) {
  const lease = await acquireJobLease(db, AUTH_PURGE_JOB, now);
  if (!lease) return;
  let sessions = 0;
  let verifications = 0;
  let drained = false;
  try {
    for (let run = 0; run < limits.maxBatches && !drained; run++) {
      const [session, verification] = await fencedJobBatch(
        db,
        lease,
        clock(),
        [
          db.prepare(PURGE_SQL("session")).bind(now, limits.batch),
          db.prepare(PURGE_SQL("verification")).bind(now, limits.batch),
        ],
        null,
      );
      const sessionCount = session?.meta.changes ?? 0;
      const verificationCount = verification?.meta.changes ?? 0;
      sessions += sessionCount;
      verifications += verificationCount;
      drained = sessionCount < limits.batch && verificationCount < limits.batch;
    }
    console.log("authPurge", { sessions, verifications, drained });
    await releaseJobLease(db, lease, clock(), drained);
  } catch (error) {
    if (error instanceof JobLeaseLost) return;
    await recordJobError(db, lease, clock(), "auth_purge_failed");
    throw new Error("Auth purge job failed.");
  }
}
