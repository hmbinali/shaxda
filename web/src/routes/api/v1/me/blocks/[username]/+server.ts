import { setBlock } from "@shaxda/db";
import { moderationEndpoints } from "@shaxda/shared/api";
import { activeOwner, database, reject, route } from "../../../_http";
import { resolvePlayer } from "../../../_players";

// UGC safety §5. Idempotent both ways; the block stays private.
export const PUT = route(
  moderationEndpoints[2],
  async (event, { params, body }) => {
    const user = activeOwner(event.locals);
    const db = database(event);
    const player = await resolvePlayer(db, params.username);
    if (player === null) {
      // Unblocking a name that no longer resolves has nothing left to do.
      if (!body.blocked) return { username: params.username, blocked: false };
      reject("player-not-found");
    }
    if (player.userId === user.id) reject("cannot-block-self");
    const outcome = await setBlock(
      db,
      user.id,
      player.userId,
      body.blocked,
      Date.now(),
    );
    if (outcome === "limited") reject("block-limit");
    return { username: player.username, blocked: body.blocked };
  },
);
