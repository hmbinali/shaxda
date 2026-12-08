-- UGC safety: player reports, blocks, the operator's action log, and retired
-- usernames. docs/mobile/release/ugc-safety.md §4–§6. Suspension comes in a
-- later migration. User ids are private and carry no FK, like the match ledger:
-- A3 finalisation scrubs these rows in deletionScrubStatements.

CREATE TABLE player_report (
  id               INTEGER PRIMARY KEY,
  reporter_user_id TEXT    NOT NULL,
  target_user_id   TEXT,                            -- NULL for a guest seat
  target_name      TEXT    NOT NULL CHECK (length(target_name) BETWEEN 1 AND 40),
  context          TEXT    NOT NULL CHECK (context IN ('profile', 'room')),
  room_code        TEXT,
  reason           TEXT    NOT NULL CHECK (reason IN ('name', 'behaviour', 'other')),
  status           TEXT    NOT NULL DEFAULT 'open'
                   CHECK (status IN ('open', 'dismissed', 'actioned')),
  created_at       INTEGER NOT NULL,
  resolved_at      INTEGER,
  resolved_by      TEXT,
  CONSTRAINT player_report_target_check CHECK (
    target_user_id IS NOT NULL OR (context = 'room' AND room_code IS NOT NULL)
  ),
  CONSTRAINT player_report_resolved_check CHECK (
    (status = 'open') = (resolved_at IS NULL)
  )
);
CREATE INDEX player_report_open_idx ON player_report (status, created_at);
CREATE INDEX player_report_reporter_idx ON player_report (reporter_user_id, created_at);
CREATE INDEX player_report_target_idx ON player_report (target_user_id, status);
CREATE INDEX player_report_resolved_idx ON player_report (resolved_at)
  WHERE resolved_at IS NOT NULL;
CREATE UNIQUE INDEX player_report_dedupe_idx
  ON player_report (reporter_user_id, target_user_id)
  WHERE status = 'open' AND target_user_id IS NOT NULL;

CREATE TABLE player_block (
  blocker_user_id TEXT    NOT NULL,
  blocked_user_id TEXT    NOT NULL,
  created_at      INTEGER NOT NULL,
  PRIMARY KEY (blocker_user_id, blocked_user_id),
  CONSTRAINT player_block_self_check CHECK (blocker_user_id <> blocked_user_id)
) WITHOUT ROWID;
CREATE INDEX player_block_blocked_idx ON player_block (blocked_user_id);

CREATE TABLE moderation_action (                   -- append-only
  id               INTEGER PRIMARY KEY,
  operator_user_id TEXT    NOT NULL,
  target_user_id   TEXT,                            -- NULL for a guest seat
  action           TEXT    NOT NULL CHECK (action IN ('dismiss', 'rename')),
  report_count     INTEGER NOT NULL CHECK (report_count >= 0),
  created_at       INTEGER NOT NULL
);

-- A retired claim keeps the name from being claimed again but no longer
-- redirects to its owner as an alias (operator force rename).
ALTER TABLE username_claim ADD COLUMN retired_at INTEGER;
