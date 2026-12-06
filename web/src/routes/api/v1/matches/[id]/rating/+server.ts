import { readMatchRating } from "@shaxda/db/rating";
import { ratingEndpoints } from "@shaxda/shared/api";
import { reject, route } from "../../../_http";
import { visibleMatch } from "../_access";

export const GET = route(ratingEndpoints[0], async (event, { params }) => {
  const { db, viewer } = await visibleMatch(event, params.id);
  return (
    (await readMatchRating(db, params.id, viewer)) ?? reject("match-not-found")
  );
});
