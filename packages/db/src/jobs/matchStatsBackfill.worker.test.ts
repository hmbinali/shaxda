import * as module from "@shaxda/shared/stats";
import { applyD1Migrations, env, type D1Migration } from "cloudflare:test";
import { sampleMatchPayloads } from "@shaxda/shared/match-fixtures";
import { beforeAll, beforeEach, expect, it, vi } from "vitest";
import { saveMatch } from "../match";
import {
  runNightlyStatsBackfill,
  runStatsBackfill,
  STATS_BACKFILL_JOB,
} from "./matchStatsBackfill";

const { DB, TEST_MIGRATIONS } = env as unknown as {
  DB: D1Database;
  TEST_MIGRATIONS: D1Migration[];
};
const base = sampleMatchPayloads.M2;
const seat = {
  capturesMade: 0,
  capturesSuffered: 0,
  jareEvents: 0,
  repeatedJareEvents: 0,
  firstPlacementJare: false,
  movementTurns: 0,
  turnsBeforeFirstCapture: null,
  maxPieceAdvantage: 0,
  blockedPlayerEvents: 0,
  spaceMakingTurns: 0,
  comeback: false,
};
const stats = {
  v: 1,
  replayV: 1,
  players: { A: seat, B: seat },
  match: {
    phaseTransitions: [{ afterAction: 4, from: "placement", to: "gameOver" }],
    longestNoCaptureRun: 0,
  },
} as const;
beforeAll(async () => applyD1Migrations(DB, TEST_MIGRATIONS));
beforeEach(async () => {
  await DB.batch([
    DB.prepare("DELETE FROM match_player"),
    DB.prepare("DELETE FROM match"),
    DB.prepare("DELETE FROM job_state WHERE name=?").bind(STATS_BACKFILL_JOB),
  ]);
});

async function insert(seq: number) {
  // Seed gaps without allocating a hundred fixtures to exercise the nightly windows.
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const id =
    "Q".repeat(18) + alphabet[Math.floor(seq / 32)] + alphabet[seq % 32];
  const result = await saveMatch(
    DB,
    { ...base, id, matchNumber: seq },
    "checksum",
  );
  expect(result.status).toBe("saved");
  await DB.prepare("UPDATE match SET seq=? WHERE id=?").bind(seq, id).run();
  return id;
}
function stored(id: string) {
  return DB.prepare(
    "SELECT stats_status,stats_json,payload_hash FROM match WHERE id=?",
  )
    .bind(id)
    .first();
}

it("defaults to dry-run, fills none and error once, reports invalid rows and preserves ledger checksums", async () => {
  const a = await insert(1);
  const b = await insert(2);
  const invalid = await insert(3);
  await DB.prepare("UPDATE match SET stats_status='error',stats_v=1 WHERE id=?")
    .bind(b)
    .run();
  await DB.prepare("UPDATE match SET winner_seat='B' WHERE id=?")
    .bind(invalid)
    .run();
  const report = vi.fn();
  const onWindow = vi.fn();
  const dry = await runStatsBackfill(DB, module, { report, onWindow });
  expect(onWindow).toHaveBeenCalledWith(dry);
  expect(dry).toEqual({
    filled: 2,
    skipped: 0,
    failed: 1,
    lastSeq: 3,
    throughSeq: 3,
  });
  expect(report).toHaveBeenCalledWith({
    seq: 3,
    id: invalid,
    code: "ledgerMismatch",
  });
  expect(await stored(a)).toMatchObject({ stats_status: "none" });
  expect(await stored(b)).toMatchObject({ stats_status: "error" });
  expect(await runStatsBackfill(DB, module, { apply: true, report })).toEqual(
    dry,
  );
  const saved = await stored(a);
  expect(saved).toEqual({
    stats_status: "ok",
    stats_json: JSON.stringify(stats),
    payload_hash: "checksum",
  });
  expect(await stored(b)).toEqual(saved);
  expect(await stored(invalid)).toMatchObject({ stats_status: "none" });
  expect(await runStatsBackfill(DB, module, { apply: true, report })).toEqual({
    ...dry,
    filled: 0,
  });
  expect(await stored(a)).toEqual(saved);
});

it("resumes against a fixed high-water mark and retries failed rows on the next nightly pass", async () => {
  const first = await insert(1);
  const second = await insert(101);
  const clock = () => 1000;
  const report = vi.fn();
  await DB.prepare("UPDATE match SET replay_v=2 WHERE id=?").bind(first).run();
  await runNightlyStatsBackfill(DB, module, clock, report);
  expect(report).toHaveBeenCalledWith({
    seq: 1,
    id: first,
    code: "unsupportedReplay",
  });
  const cursor = await DB.prepare("SELECT cursor FROM job_state WHERE name=?")
    .bind(STATS_BACKFILL_JOB)
    .first<{ cursor: string }>();
  expect(JSON.parse(cursor!.cursor)).toEqual({
    afterSeq: 100,
    throughSeq: 101,
    failures: 1,
  });
  const later = await insert(102);
  await DB.prepare("UPDATE match SET replay_v=1 WHERE id=?").bind(first).run();
  await runNightlyStatsBackfill(DB, module, clock, report);
  expect(await stored(second)).toMatchObject({ stats_status: "ok" });
  expect(await stored(later)).toMatchObject({ stats_status: "none" });
  expect(await stored(first)).toMatchObject({ stats_status: "none" });
  const nextDay = () => 86_401_000;
  await runNightlyStatsBackfill(DB, module, nextDay, report);
  await runNightlyStatsBackfill(DB, module, nextDay, report);
  expect(await stored(first)).toMatchObject({ stats_status: "ok" });
  expect(await stored(later)).toMatchObject({ stats_status: "ok" });
});

it("rolls back a window on lease expiry and skips a concurrent successful fill", async () => {
  const id = await insert(1);
  let now = 0;
  const slow = {
    ...module,
    deriveMatchStats: (
      input: Parameters<typeof module.deriveMatchStats>[0],
    ) => {
      now += 6 * 60_000;
      return module.deriveMatchStats(input);
    },
  };
  await runNightlyStatsBackfill(DB, slow, () => now);
  expect(await stored(id)).toMatchObject({ stats_status: "none" });
  const raced = {
    prepare: DB.prepare.bind(DB),
    async batch(writes: D1PreparedStatement[]) {
      await DB.prepare(
        "UPDATE match SET stats_status='ok', stats_v=1, stats_json=? WHERE id=?",
      )
        .bind(JSON.stringify(stats), id)
        .run();
      return DB.batch(writes);
    },
  } as unknown as D1Database;
  expect(await runStatsBackfill(raced, module, { apply: true })).toMatchObject({
    filled: 0,
    skipped: 1,
    failed: 0,
  });
});
