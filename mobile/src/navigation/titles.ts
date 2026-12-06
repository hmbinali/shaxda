import { matchReplay } from "@shaxda/i18n/records";
import { siteContent } from "@shaxda/i18n";

const { tabs } = siteContent.so.progression;
export const tabTitles = {
  index: tabs.play,
  leaderboard: tabs.rank,
  account: tabs.me,
} as const;

// Keys are Expo Router screen names relative to the root Stack.
export const routeTitles = {
  "local/index": "Ciyaar gudaha", // TODO(translation-review)
  "local/ai": "Ka ciyaar kombiyuutarka", // TODO(translation-review)
  "learn/index": "Baro Shaxda", // TODO(translation-review)
  "learn/[lesson]": "Cashar", // TODO(translation-review)
  online: "Ciyaar khadka", // TODO(translation-review)
  quickmatch: "Ciyaar degdeg ah", // TODO(translation-review)
  history: "Taariikhda ciyaaraha", // TODO(translation-review)
  "match/[id]/index": "Faahfaahinta ciyaarta", // TODO(translation-review)
  "match/[id]/replay": matchReplay.title,
  "u/[username]": "Astaanta ciyaartoyga", // TODO(translation-review)
  login: "Gal", // TODO(translation-review)
  register: "Dooro magac", // TODO(translation-review)
  "account/avatar": "Sawirka", // TODO(translation-review)
  "account/delete": "Tirtir akoonka", // TODO(translation-review)
  "+not-found": "Boggan lama helin", // TODO(translation-review)
} as const;
