import { responseFixtures, friendlyMatchFixture } from "@shaxda/shared/api";
import type { testStore } from "../_test-store";

export function saveFixture(
  store: ReturnType<typeof testStore>,
  rated: boolean,
  endedAt = Date.now(),
  id: string = rated
    ? responseFixtures.matchDetail.match.id
    : friendlyMatchFixture.match.id,
) {
  const { match, replay, players } = responseFixtures.matchDetail;
  store.sql
    .prepare(
      `INSERT INTO match
    (id,room_code,room_created_at,match_number,mode,rated,consent_policy_v,rules_v,replay_v,replay,starting_seat,
     winner_seat,end_reason,action_count,payload_hash,started_at,ended_at)
    VALUES(?,?,?,1,'invite',?,?,1,1,?,?,?,?,?,'fixture',?,?)`,
    )
    .run(
      id,
      id.slice(-6),
      endedAt,
      Number(rated),
      rated ? 1 : null,
      JSON.stringify(replay.replay),
      match.startingSeat,
      match.winnerSeat,
      match.endReason,
      match.actionCount,
      endedAt - 100,
      endedAt,
    );
  const insert = store.sql.prepare(
    "INSERT INTO match_player(match_id,seat,user_id,result,pieces_left,captured,ended_at) VALUES(?,?,?,?,?,?,?)",
  );
  for (const seat of ["A", "B"] as const) {
    const player = players[seat];
    insert.run(
      id,
      seat,
      seat === "A" ? "owner" : "opponent",
      player.result,
      player.piecesLeft,
      player.captured,
      endedAt,
    );
  }
  return id;
}
