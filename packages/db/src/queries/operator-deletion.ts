import type { D1Database } from "@cloudflare/workers-types";
import { normalizeUsername, usernameSchema } from "@shaxda/shared";
import { DELETION_GRACE_MS, requestDeletion } from "./account-deletion";

// Operator path for deletion requests that arrive by email (runbook §9). It
// finds the account by email or username only, never by an id a sender
// supplies, and records the request through the same requestDeletion the app
// uses, so the 7-day cancel window and due date match the in-app path.

export type DeletionLookup = { email: string } | { username: string };

export type DeletionTarget = {
  id: string;
  username: string | null;
  maskedEmail: string;
  state: "active" | "pending" | "deleted";
};

export type DeletionCheck =
  | { ok: true; target: DeletionTarget }
  | { ok: false; reason: "notFound" | "ambiguous" | "pending" | "deleted" };

const EMAIL = /^[^\s@]+@[^\s@]+$/;

export function parseDeletionLookup(values: {
  email?: string;
  username?: string;
}): DeletionLookup {
  const { email, username } = values;
  if ((email === undefined) === (username === undefined))
    throw new Error("Give exactly one of --email or --username.");
  if (email !== undefined) {
    const value = email.trim();
    if (value.length > 320 || !EMAIL.test(value))
      throw new Error("Invalid email address.");
    return { email: value };
  }
  const value = normalizeUsername(username ?? "");
  if (!usernameSchema.safeParse(value).success)
    throw new Error("Invalid username.");
  return { username: value };
}

export function maskEmail(email: string): string {
  const at = email.lastIndexOf("@");
  if (at < 1) return "***";
  return `${email[0]}***@${email.slice(at + 1)}`;
}

type Row = {
  id: string;
  username: string | null;
  email: string;
  deletion_requested_at: number | null;
  deleted_at: number | null;
};

export async function findDeletionTargets(
  db: D1Database,
  lookup: DeletionLookup,
): Promise<DeletionTarget[]> {
  const columns =
    "SELECT id, username, email, deletion_requested_at, deleted_at FROM user";
  const statement =
    "email" in lookup
      ? db
          .prepare(`${columns} WHERE email IN (?1, ?2) LIMIT 3`)
          .bind(lookup.email, lookup.email.toLowerCase())
      : db
          .prepare(`${columns} WHERE username = ?1 LIMIT 3`)
          .bind(lookup.username);
  const { results } = await statement.all<Row>();
  return results.map((row) => ({
    id: row.id,
    username: row.username,
    maskedEmail: maskEmail(row.email),
    state:
      row.deleted_at !== null
        ? "deleted"
        : row.deletion_requested_at !== null
          ? "pending"
          : "active",
  }));
}

export function checkDeletionTargets(
  targets: readonly DeletionTarget[],
): DeletionCheck {
  if (targets.length === 0) return { ok: false, reason: "notFound" };
  if (targets.length > 1) return { ok: false, reason: "ambiguous" };
  const [target] = targets as [DeletionTarget];
  if (target.state !== "active") return { ok: false, reason: target.state };
  return { ok: true, target };
}

// Returns the new due time, or null when another request got there first.
export async function confirmOperatorDeletion(
  db: D1Database,
  id: string,
  now: number,
): Promise<number | null> {
  const dueAt = await requestDeletion(db, id, now);
  return dueAt === now + DELETION_GRACE_MS ? dueAt : null;
}
