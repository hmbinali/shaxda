import { readOwnerPeriodPoints } from "@shaxda/db";
import { periodPointsEndpoints } from "@shaxda/shared/api";
import { periodRange } from "@shaxda/shared/progression";
import { activeOwner, database, reject, route } from "../../../_http";

export const GET = route(
  periodPointsEndpoints[1],
  async (event, { query: { period } }) => {
    const user = activeOwner(event.locals);
    if (event.platform?.env.PROGRESSION_ENABLED !== "true")
      reject("progressionDisabled");
    return readOwnerPeriodPoints(
      database(event),
      user.id,
      periodRange(period, Date.now()),
    );
  },
);
