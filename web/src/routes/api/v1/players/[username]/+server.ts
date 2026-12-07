import {
  readProfileRecord,
  resolveProfile,
  readHeadToHead,
  readEquippedCosmetics,
  readRatingHistory,
} from "@shaxda/db";
import { allowedGoogleAvatarUrl } from "@shaxda/shared";
import { profileEndpoints } from "@shaxda/shared/api";
import { route, database, reject, ProfileAlias } from "../../_http";
import { participant } from "../../_participant";

export const GET = route(
  profileEndpoints[0],
  async (event, { params, query }) => {
    const db = database(event);
    const target = await resolveProfile(db, params.username);
    if (target.kind === "missing") reject("player-not-found");
    if (target.kind === "alias") {
      const path =
        "/api/v1/players/" + encodeURIComponent(target.currentUsername);
      throw new ProfileAlias(
        path +
          (event.url.searchParams.has("days") ? "?days=" + query.days : ""),
      );
    }
    const { session, user, pendingDeletion } = event.locals;
    const viewer =
      !pendingDeletion && user?.username && session?.userId === user.id
        ? user.id
        : null;
    const isOwner = viewer === target.userId;
    const asOf = Date.now();
    const unavailable = () => ({ kind: "unavailable" });
    const [record, ratingHistory, headToHead] = await Promise.all([
      readProfileRecord(
        db,
        target.userId,
        asOf,
        event.platform?.env.PROGRESSION_ENABLED === "true",
      ),
      readRatingHistory(db, target.userId, query.days, asOf).catch(unavailable),
      viewer && !isOwner
        ? readHeadToHead(db, viewer, target.userId, asOf).catch(unavailable)
        : null,
    ]);
    return {
      ...record,
      ...(record.level === undefined
        ? {}
        : {
            equipped: await readEquippedCosmetics(
              db,
              target.userId,
              record.level,
            ),
          }),
      profile: {
        ...target.profile,
        imageUrl: allowedGoogleAvatarUrl(target.profile.imageUrl),
      },
      isOwner,
      matches: record.matches.map(({ opponent, ...match }) => ({
        ...match,
        opponent: participant(opponent),
      })),
      ratingHistory,
      headToHead,
    };
  },
);
