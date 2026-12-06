import type { D1Database } from "@cloudflare/workers-types";

// Read both optional panels in one key lookup after H2 admits the viewer.
export async function readMatchPanels(db: D1Database, id: string) {
  return db
    .prepare(
      `SELECT rules_v, replay_v, replay, stats_v, stats_status, stats_json
      FROM match WHERE id = ?`,
    )
    .bind(id)
    .first<{
      rules_v: number;
      replay_v: number;
      replay: string;
      stats_v: number | null;
      stats_status: "none" | "error" | "ok";
      stats_json: string | null;
    }>();
}
