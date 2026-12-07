CREATE TABLE player_cosmetic (
  user_id    TEXT    PRIMARY KEY,
  board_id   TEXT    NOT NULL,
  stone_id   TEXT    NOT NULL,
  updated_at INTEGER NOT NULL
);
