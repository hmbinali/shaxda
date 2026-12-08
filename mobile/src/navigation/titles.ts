import { learnOnboarding } from "@shaxda/i18n/learn-onboarding";
import { quickMatch } from "@shaxda/i18n/quick-match";
import { matchReplay } from "@shaxda/i18n/records";
import { siteContent } from "@shaxda/i18n";
import { homeCopy } from "../home/copy";

const { nav } = siteContent.so;
const { tabs } = siteContent.so.progression;
export const tabTitles = {
  index: tabs.play,
  leaderboard: tabs.rank,
  account: tabs.me,
} as const;

// Keys are Expo Router screen names relative to the root Stack.
export const routeTitles = {
  // A screen opened from Home carries the name of its Home row, so a player
  // who taps a row lands under the same words.
  "local/index": nav.localPlay,
  "local/ai": learnOnboarding.game.playComputer,
  "learn/index": nav.learnRules,
  "learn/[lesson]": "Cashar", // TODO(translation-review)
  online: homeCopy.friend,
  quickmatch: quickMatch.title,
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
