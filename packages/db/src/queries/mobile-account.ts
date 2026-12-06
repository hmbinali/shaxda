import type { D1Database } from "@cloudflare/workers-types";

export function readOwnerSettings(db: D1Database, id: string) {
  return db
    .prepare(
      `SELECT username, username_changed_at, avatar_mode, image, email, created_at, deletion_due_at
     FROM user WHERE id = ? AND deleted_at IS NULL`,
    )
    .bind(id)
    .first<{
      username: string | null;
      username_changed_at: number | null;
      avatar_mode: "google" | "initial";
      image: string | null;
      email: string;
      created_at: number;
      deletion_due_at: number | null;
    }>();
}
