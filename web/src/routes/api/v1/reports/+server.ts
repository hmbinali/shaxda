import { fileReport } from "@shaxda/db";
import { moderationEndpoints } from "@shaxda/shared/api";
import { activeOwner, database, reject, route } from "../_http";
import { resolvePlayer } from "../_players";

// UGC safety §4: one report, no free text, at most 10 a day per account.
export const POST = route(moderationEndpoints[0], async (event, { body }) => {
  const user = activeOwner(event.locals);
  const db = database(event);
  const { target, context, reason } = body;
  let reported: Parameters<typeof fileReport>[1]["target"];
  if (target.kind === "account") {
    const player = await resolvePlayer(db, target.username);
    if (player === null) reject("player-not-found");
    if (player.userId === user.id) reject("cannot-report-self");
    reported = {
      kind: "account",
      userId: player.userId,
      name: target.username,
    };
  } else {
    reported = {
      kind: "guest",
      name: target.displayName,
      roomCode: target.roomCode,
    };
  }
  const outcome = await fileReport(db, {
    reporterId: user.id,
    target: reported,
    context,
    reason,
    now: Date.now(),
  });
  if (outcome === "limited") reject("report-limit");
  return { received: true };
});
