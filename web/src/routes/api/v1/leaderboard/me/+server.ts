import { readLeaderboardStanding } from "@shaxda/db";
import { leaderboardEndpoints } from "@shaxda/shared/api";
import {
  allowedGoogleAvatarUrl,
  avatarColorForUserId,
  avatarInitial,
  avatarModeSchema,
} from "@shaxda/shared";
import { database, route } from "../../_http";

export const GET = route(leaderboardEndpoints[1], async (event) => {
  const { user, session, pendingDeletion } = event.locals;
  if (pendingDeletion)
    return {
      status: "signedOut",
      account: { status: "pendingDeletion", dueAt: pendingDeletion.dueAt },
    };
  if (!user || session?.userId !== user.id)
    return { status: "signedOut", account: null };
  if (!user.username)
    return { status: "incomplete", account: { status: "incomplete" } };
  const avatarMode = avatarModeSchema.catch("initial").parse(user.avatarMode);
  const account = {
    status: "complete",
    username: user.username,
    avatarMode,
    imageUrl:
      avatarMode === "google" ? allowedGoogleAvatarUrl(user.image) : null,
    initial: avatarInitial(user.username),
    avatarColor: avatarColorForUserId(user.id),
  };
  return {
    status: "complete",
    account,
    ...(await readLeaderboardStanding(database(event), {
      userId: user.id,
      asOf: Date.now(),
      progression: event.platform?.env.PROGRESSION_ENABLED === "true",
    })),
  };
});
