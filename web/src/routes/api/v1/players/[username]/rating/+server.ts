import { ratingEndpoints } from "@shaxda/shared/api";
import { readPlayerRating } from "$lib/server/playerRating";
import { database, reject, route } from "../../../_http";

export const GET = route(ratingEndpoints[1], async (event, { params }) => {
  return (
    (await readPlayerRating(
      database(event),
      params.username,
      Date.now(),
      event.platform?.env.PROGRESSION_ENABLED === "true",
    )) ?? reject("player-not-found")
  );
});
