import { accountEndpoints } from "./account";
import { historyEndpoints } from "./history";
import { leaderboardEndpoints } from "./leaderboard";
import { matchEndpoints } from "./match";
import { meEndpoints } from "./me";
import { moderationEndpoints } from "./moderation";
import { periodPointsEndpoints } from "./period-points";
import { profileEndpoints } from "./profile";
import { progressionEndpoints } from "./progression";
import { ratingEndpoints } from "./rating";

export * from "./account";
export * from "./common";
export * from "./fixtures";
export * from "./history";
export * from "./leaderboard";
export * from "./match";
export * from "./me";
export * from "./moderation";
export * from "./period-points";
export * from "./profile";
export * from "./progression";
export * from "./quickmatch";
export * from "./rating";
export * from "./replay";
export * from "./stats";

export const endpoints = [
  ...meEndpoints,
  ...accountEndpoints,
  ...historyEndpoints,
  ...matchEndpoints,
  ...ratingEndpoints,
  ...profileEndpoints,
  ...leaderboardEndpoints,
  ...periodPointsEndpoints,
  ...progressionEndpoints,
  ...moderationEndpoints,
] as const;
