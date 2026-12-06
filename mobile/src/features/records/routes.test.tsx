import { responseFixtures } from "@shaxda/shared/api";
import { fireEvent, renderRouter } from "expo-router/testing-library";
import { Text } from "react-native";
import HistoryRoute from "../../../app/history";
import MatchRoute from "../../../app/match/[id]/index";
import ReplayRoute from "../../../app/match/[id]/replay";
import ProfileRoute from "../../../app/u/[username]";
import LeaderboardRoute from "../../../app/leaderboard";
import { routeTitles } from "@/navigation/titles";
import { historyCopy, matchCopy } from "./ui";

// This suite mounts the real Expo navigator and follows native links.
jest.setTimeout(60_000);

const routes = {
  history: HistoryRoute,
  "match/[id]/index": MatchRoute,
  "match/[id]/replay": ReplayRoute,
  "u/[username]": ProfileRoute,
  leaderboard: LeaderboardRoute,
  "+not-found": () => <Text>{routeTitles["+not-found"]}</Text>,
};
const id = responseFixtures.matchDetail.match.id;
test("opens a saved game and steps into its native replay via the route links", async () => {
  const app = await renderRouter(routes, { initialUrl: "/history" });
  await fireEvent.press(await app.findByText(historyCopy.row.view));
  expect(await app.findByText(matchCopy.details.duration)).toBeVisible();
  expect(app.getPathname()).toBe("/match/" + id);
  await fireEvent.press(app.getByText(routeTitles["match/[id]/replay"]));
  expect(await app.findByText(/^0 \/ 4/)).toBeVisible();
  expect(app.getPathname()).toBe("/match/" + id + "/replay");
});
test("opens the universal match link at the requested position", async () => {
  const app = await renderRouter(routes, {
    initialUrl: "/match/" + id + "?a=200",
  });
  expect(await app.findByText(/^4 \/ 4/)).toBeVisible();
});
test("invalid identifiers retain the shared not-found route", async () => {
  const app = await renderRouter(routes, { initialUrl: "/match/invalid" });
  expect(await app.findByText(routeTitles["+not-found"])).toBeVisible();
});
