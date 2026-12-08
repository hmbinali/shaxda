// UGC safety: reports, blocks and the operator's actions.
// docs/mobile/release/ugc-safety.md §4–§6. Callers pass verified internal ids;
// no function here accepts an id from a request.
import type { AnyD1Database } from "drizzle-orm/d1";
import { ACTIVE_PUBLIC_USER } from "./public-profile";

export const REPORT_LIMIT = 10;
export const REPORT_WINDOW_MS = 24 * 60 * 60 * 1000;
export const BLOCK_LIMIT = 200;
export const REPORT_RETENTION_MS = 180 * 24 * 60 * 60 * 1000;

export type ReportReason = "name" | "behaviour" | "other";
export type ReportContext = "profile" | "room";
export type ReportTarget =
  | { kind: "account"; userId: string; name: string }
  | { kind: "guest"; name: string; roomCode: string };

export type FileReportInput = {
  reporterId: string;
  target: ReportTarget;
  context: ReportContext;
  reason: ReportReason;
  now: number;
};

export const INSERT_REPORT_SQL = `
  INSERT INTO player_report
    (reporter_user_id, target_user_id, target_name, context, room_code, reason, created_at)
  SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7
  WHERE (SELECT COUNT(*) FROM player_report
         WHERE reporter_user_id = ?1 AND created_at > ?8) < ?9
  ON CONFLICT (reporter_user_id, target_user_id)
    WHERE status = 'open' AND target_user_id IS NOT NULL
  DO NOTHING`;

/**
 * Stores one report. A repeat open report on the same account is accepted
 * without a second row. The rolling limit counts rows, so a duplicate never
 * uses up the reporter's allowance.
 */
export async function fileReport(
  db: AnyD1Database,
  input: FileReportInput,
): Promise<"received" | "limited"> {
  const { reporterId, target, context, reason, now } = input;
  const since = now - REPORT_WINDOW_MS;
  const result = await db
    .prepare(INSERT_REPORT_SQL)
    .bind(
      reporterId,
      target.kind === "account" ? target.userId : null,
      target.name,
      context,
      target.kind === "guest" ? target.roomCode : null,
      reason,
      now,
      since,
      REPORT_LIMIT,
    )
    .run();
  if (result.meta.changes > 0) return "received";
  const count = await db
    .prepare(
      "SELECT COUNT(*) AS n FROM player_report WHERE reporter_user_id = ?1 AND created_at > ?2",
    )
    .bind(reporterId, since)
    .first<{ n: number }>();
  return (count?.n ?? 0) >= REPORT_LIMIT ? "limited" : "received";
}

/** Blocks or unblocks. Both directions are idempotent. */
export async function setBlock(
  db: AnyD1Database,
  blockerId: string,
  blockedId: string,
  blocked: boolean,
  now: number,
): Promise<"saved" | "limited"> {
  if (!blocked) {
    await db
      .prepare(
        "DELETE FROM player_block WHERE blocker_user_id = ?1 AND blocked_user_id = ?2",
      )
      .bind(blockerId, blockedId)
      .run();
    return "saved";
  }
  const result = await db
    .prepare(
      `INSERT INTO player_block (blocker_user_id, blocked_user_id, created_at)
       SELECT ?1, ?2, ?3
       WHERE (SELECT COUNT(*) FROM player_block WHERE blocker_user_id = ?1) < ?4
       ON CONFLICT (blocker_user_id, blocked_user_id) DO NOTHING`,
    )
    .bind(blockerId, blockedId, now, BLOCK_LIMIT)
    .run();
  if (result.meta.changes > 0) return "saved";
  const existing = await db
    .prepare(
      "SELECT 1 AS ok FROM player_block WHERE blocker_user_id = ?1 AND blocked_user_id = ?2",
    )
    .bind(blockerId, blockedId)
    .first();
  return existing ? "saved" : "limited";
}

/** Current public usernames of the accounts this owner blocks. */
export async function listBlockedUsernames(
  db: AnyD1Database,
  blockerId: string,
): Promise<string[]> {
  const { results } = await db
    .prepare(
      `SELECT u.username AS username
       FROM player_block b
       JOIN user u ON u.id = b.blocked_user_id
       WHERE b.blocker_user_id = ?1 AND ${ACTIVE_PUBLIC_USER}
       ORDER BY u.username`,
    )
    .bind(blockerId)
    .all<{ username: string }>();
  return results.map(({ username }: { username: string }) => username);
}

export type OpenReportGroup = {
  /** `account:<id>` or `guest:<room>:<name>`; opaque to the page. */
  key: string;
  kind: "account" | "guest";
  /** The account's current username, or the guest name as reported. */
  currentName: string | null;
  reportedName: string;
  roomCode: string | null;
  count: number;
  reasons: ReportReason[];
  firstAt: number;
  lastAt: number;
};

type OpenReportRow = {
  key: string;
  target_user_id: string | null;
  reported_name: string;
  room_code: string | null;
  count: number;
  reasons: string;
  first_at: number;
  last_at: number;
  current_name: string | null;
};

/** Open reports grouped by target, most reported first. Operator only. */
export async function listOpenReports(
  db: AnyD1Database,
  limit = 100,
): Promise<OpenReportGroup[]> {
  const { results } = await db
    .prepare(
      `SELECT
         CASE WHEN r.target_user_id IS NOT NULL
              THEN 'account:' || r.target_user_id
              ELSE 'guest:' || r.room_code || ':' || r.target_name END AS key,
         r.target_user_id AS target_user_id,
         MAX(r.target_name) AS reported_name,
         r.room_code AS room_code,
         COUNT(*) AS count,
         group_concat(DISTINCT r.reason) AS reasons,
         MIN(r.created_at) AS first_at,
         MAX(r.created_at) AS last_at,
         u.username AS current_name
       FROM player_report r
       LEFT JOIN user u ON u.id = r.target_user_id
       WHERE r.status = 'open'
       GROUP BY key
       ORDER BY count DESC, last_at DESC, key
       LIMIT ?1`,
    )
    .bind(limit)
    .all<OpenReportRow>();
  return results.map((row: OpenReportRow) => ({
    key: row.key,
    kind: row.target_user_id === null ? "guest" : "account",
    currentName:
      row.target_user_id === null ? row.reported_name : row.current_name,
    reportedName: row.reported_name,
    roomCode: row.target_user_id === null ? row.room_code : null,
    count: row.count,
    reasons: row.reasons.split(",").sort() as ReportReason[],
    firstAt: row.first_at,
    lastAt: row.last_at,
  }));
}

/** Parses a key from `listOpenReports`; anything else is null. */
export function parseReportKey(
  key: string,
):
  | { kind: "account"; userId: string }
  | { kind: "guest"; roomCode: string; name: string }
  | null {
  const account = /^account:(.{1,128})$/s.exec(key);
  if (account) return { kind: "account", userId: account[1]! };
  const guest = /^guest:([^:]{1,16}):(.{1,40})$/s.exec(key);
  if (guest) return { kind: "guest", roomCode: guest[1]!, name: guest[2]! };
  return null;
}

type ReportKey = NonNullable<ReturnType<typeof parseReportKey>>;

function matchTarget(target: ReportKey): { sql: string; args: string[] } {
  return target.kind === "account"
    ? { sql: "target_user_id = ?3", args: [target.userId] }
    : {
        sql: "target_user_id IS NULL AND room_code = ?3 AND target_name = ?4",
        args: [target.roomCode, target.name],
      };
}

function purgeResolved(db: AnyD1Database, now: number) {
  return db
    .prepare(
      "DELETE FROM player_report WHERE resolved_at IS NOT NULL AND resolved_at < ?1",
    )
    .bind(now - REPORT_RETENTION_MS);
}

/** Marks the target's open reports dismissed and logs the action. */
export async function dismissReports(
  db: AnyD1Database,
  operatorId: string,
  target: ReportKey,
  now: number,
): Promise<number> {
  const { sql, args } = matchTarget(target);
  const open = `FROM player_report WHERE status = 'open' AND ${sql}`;
  const [, updated] = await db.batch([
    db
      .prepare(
        `INSERT INTO moderation_action (operator_user_id, target_user_id, action, report_count, created_at)
         SELECT ?2, ?5, 'dismiss', (SELECT COUNT(*) ${open}), ?1
         WHERE EXISTS (SELECT 1 ${open})`,
      )
      .bind(
        now,
        operatorId,
        ...(args.length === 1 ? [args[0], null] : args),
        target.kind === "account" ? target.userId : null,
      ),
    db
      .prepare(
        `UPDATE player_report SET status = 'dismissed', resolved_at = ?1, resolved_by = ?2
         WHERE status = 'open' AND ${sql} RETURNING id`,
      )
      .bind(now, operatorId, ...args),
    purgeResolved(db, now),
  ]);
  return updated?.results.length ?? 0;
}

const RENAME_ALPHABET = "abcdefghijklmnopqrstuvwxyz0123456789";

function randomSuffix(): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  let out = "";
  for (const byte of bytes) out += RENAME_ALPHABET[byte % 36];
  return out;
}

/**
 * Operator force rename. The old name is retired (kept, so nobody can claim
 * it, but it no longer redirects), the account gets `ciyaaryahan_xxxxxx`, the
 * rename cooldown is cleared so the player can choose a new name at once, and
 * the account's open reports are marked actioned.
 */
export async function forceRename(
  db: AnyD1Database,
  operatorId: string,
  userId: string,
  now: number,
  suffix: () => string = randomSuffix,
): Promise<{ kind: "renamed"; username: string } | { kind: "missing" }> {
  const current = await db
    .prepare(
      `SELECT username FROM user u WHERE u.id = ?1 AND ${ACTIVE_PUBLIC_USER}`,
    )
    .bind(userId)
    .first<{ username: string }>();
  if (!current) return { kind: "missing" };
  const old = current.username;

  for (let attempt = 0; attempt < 3; attempt++) {
    const next = `ciyaaryahan_${suffix()}`;
    const active = `EXISTS (SELECT 1 FROM user u WHERE u.id = ?1 AND u.username = ?2 AND u.deletion_requested_at IS NULL)`;
    const renamed = `EXISTS (SELECT 1 FROM user WHERE id = ?1 AND username = ?3)`;
    try {
      const results = await db.batch([
        db
          .prepare(
            `UPDATE username_claim SET released_at = COALESCE(released_at, ?3), retired_at = ?3
             WHERE user_id = ?1 AND username = ?2 AND ${active}`,
          )
          .bind(userId, old, now),
        db
          .prepare(
            `INSERT INTO username_claim (username, user_id, claimed_at, released_at)
             SELECT ?3, ?1, ?4, NULL WHERE ${active}`,
          )
          .bind(userId, old, next, now),
        db
          .prepare(
            `UPDATE user SET username = ?3, name = ?3, username_changed_at = NULL, updated_at = ?4
             WHERE id = ?1 AND username = ?2 AND deletion_requested_at IS NULL RETURNING id`,
          )
          .bind(userId, old, next, now),
        db
          .prepare(
            `INSERT INTO moderation_action (operator_user_id, target_user_id, action, report_count, created_at)
             SELECT ?2, ?1, 'rename',
               (SELECT COUNT(*) FROM player_report WHERE target_user_id = ?1 AND status = 'open'), ?4
             WHERE ${renamed}`,
          )
          .bind(userId, operatorId, next, now),
        db
          .prepare(
            `UPDATE player_report SET status = 'actioned', resolved_at = ?4, resolved_by = ?2
             WHERE target_user_id = ?1 AND status = 'open' AND ${renamed}`,
          )
          .bind(userId, operatorId, next, now),
        purgeResolved(db, now),
      ]);
      if ((results[2]?.results.length ?? 0) === 0) return { kind: "missing" };
      return { kind: "renamed", username: next };
    } catch (error) {
      // A suffix collision fails the claim insert and rolls the batch back.
      if (attempt === 2) throw error;
    }
  }
  return { kind: "missing" };
}
