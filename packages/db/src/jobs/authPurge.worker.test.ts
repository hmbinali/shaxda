import {
  applyD1Migrations,
  env,
  reset,
  type D1Migration,
} from "cloudflare:test";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AUTH_PURGE_JOB, PURGE_SQL, runAuthPurgeJob } from "./authPurge";
import { acquireJobLease } from "./lease";

const { DB: db, TEST_MIGRATIONS } = env as unknown as {
  DB: D1Database;
  TEST_MIGRATIONS: D1Migration[];
};
const now = Date.parse("2026-11-14T00:18:00Z");

async function seed(
  table: "session" | "verification",
  rows: Array<[id: string, expiresAt: number]>,
) {
  await db.batch(
    rows.map(([id, expiresAt]) =>
      table === "session"
        ? db
            .prepare(
              `INSERT INTO session (id, token, user_id, created_at, updated_at, expires_at, ip_address, user_agent)
               VALUES (?1, ?1, 'owner', 0, 0, ?2, '203.0.113.7', 'agent')`,
            )
            .bind(id, expiresAt)
        : db
            .prepare(
              "INSERT INTO verification (id, identifier, value, expires_at) VALUES (?1, ?1, 'state', ?2)",
            )
            .bind(id, expiresAt),
    ),
  );
}

async function ids(table: "session" | "verification") {
  const { results } = await db
    .prepare(`SELECT id FROM ${table} ORDER BY id`)
    .all<{ id: string }>();
  return results.map(({ id }) => id);
}

function lastSuccess() {
  return db
    .prepare("SELECT last_success_at FROM job_state WHERE name = ?")
    .bind(AUTH_PURGE_JOB)
    .first<number | null>("last_success_at");
}

beforeEach(async () => {
  await applyD1Migrations(db, TEST_MIGRATIONS);
  await db
    .prepare(
      "INSERT INTO user (id, name, email, updated_at) VALUES ('owner', 'owner', 'owner@example.test', 0)",
    )
    .run();
});
afterEach(async () => {
  vi.restoreAllMocks();
  await reset();
});

describe("auth purge", () => {
  it("walks the expires_at indexes instead of scanning", async () => {
    for (const table of ["session", "verification"] as const) {
      const { results } = await db
        .prepare(`EXPLAIN QUERY PLAN ${PURGE_SQL(table)}`)
        .bind(now, 500)
        .all<{ detail: string }>();
      const plan = results.map(({ detail }) => detail).join("\n");
      expect(plan).toContain(`USING COVERING INDEX ${table}_expires_at_idx`);
      expect(plan).not.toMatch(/\bSCAN\b/);
    }
  });

  it("deletes expired rows, keeps live ones and logs counts only", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    await seed("session", [
      ["s-old", now - 8 * 86_400_000],
      ["s-just", now - 1],
      ["s-edge", now],
      ["s-live", now + 86_400_000],
    ]);
    await seed("verification", [
      ["v-old", now - 600_000],
      ["v-live", now + 600_000],
    ]);

    await runAuthPurgeJob(db, now, () => now);

    expect(await ids("session")).toEqual(["s-edge", "s-live"]);
    expect(await ids("verification")).toEqual(["v-live"]);
    expect(await lastSuccess()).toBe(now);
    expect(log.mock.calls).toEqual([
      ["authPurge", { sessions: 2, verifications: 1, drained: true }],
    ]);
  });

  it("stops at the per-run cap and finishes on the next run", async () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    const limits = { batch: 2, maxBatches: 2 };
    await seed(
      "session",
      Array.from({ length: 7 }, (_, index) => [`s-${index}`, now - 1 - index]),
    );
    await seed("session", [["s-live", now + 86_400_000]]);
    await seed(
      "verification",
      Array.from({ length: 5 }, (_, index) => [`v-${index}`, now - 1 - index]),
    );

    await runAuthPurgeJob(db, now, () => now, limits);
    // Two batches of two per table: the oldest four rows of each table go,
    // and the run is not marked complete.
    expect(await ids("session")).toEqual(["s-0", "s-1", "s-2", "s-live"]);
    expect(await ids("verification")).toEqual(["v-0"]);
    expect(await lastSuccess()).toBeNull();

    const next = now + 60_000;
    await runAuthPurgeJob(db, next, () => next, limits);
    expect(await ids("session")).toEqual(["s-live"]);
    expect(await ids("verification")).toEqual([]);
    expect(await lastSuccess()).toBe(next);
  });

  it("does nothing while another run holds the lease", async () => {
    await seed("session", [["s-old", now - 1]]);
    expect(await acquireJobLease(db, AUTH_PURGE_JOB, now)).not.toBeNull();

    await runAuthPurgeJob(db, now + 1, () => now + 1);

    expect(await ids("session")).toEqual(["s-old"]);
  });
});
