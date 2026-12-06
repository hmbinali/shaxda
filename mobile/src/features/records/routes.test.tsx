import { matchReplay, profile } from "@shaxda/i18n/records";
import { responseFixtures } from "@shaxda/shared/api";
import { fireEvent, renderRouter } from "expo-router/testing-library";
import { Slot } from "expo-router";
import { RecordsProvider } from "./resource";
import { Text } from "react-native";
import HistoryRoute from "../../../app/history";
import MatchRoute from "../../../app/match/[id]/index";
import ReplayRoute from "../../../app/match/[id]/replay";
import ProfileRoute from "../../../app/u/[username]";
import LeaderboardRoute from "../../../app/(tabs)/leaderboard";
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
function openWithFetch(
  initialUrl: string,
  fetchWeb: (path: string) => Promise<Response>,
) {
  return renderRouter(
    {
      ...routes,
      _layout: () => (
        <RecordsProvider fetchWeb={fetchWeb}>
          <Slot />
        </RecordsProvider>
      ),
    },
    { initialUrl },
  );
}
const id = responseFixtures.matchDetail.match.id;
test("opens a saved game and steps into its native replay via the route links", async () => {
  const payloads: Record<string, unknown> = {
    "/api/v1/history": responseFixtures.history,
    ["/api/v1/matches/" + id]: responseFixtures.matchDetail,
    ["/api/v1/matches/" + id + "/rating"]: responseFixtures.matchRating,
  };
  const fetchWeb = jest.fn(async (path: string) => {
    const body = payloads[path.split("?")[0]];
    if (!body) throw Error("Unexpected records read");
    return new Response(JSON.stringify(body), { status: 200 });
  });
  const app = await openWithFetch("/history", fetchWeb);
  await fireEvent.press(await app.findByText(historyCopy.row.view));
  expect(await app.findByText(matchCopy.details.duration)).toBeVisible();
  expect(app.getPathname()).toBe("/match/" + id);
  await fireEvent.press(app.getByText(matchReplay.title));
  expect(await app.findByText(/^0 \/ 4/)).toBeVisible();
  expect(app.getPathname()).toBe("/match/" + id + "/replay");
  const reads = fetchWeb.mock.calls.length;
  await fireEvent.press(
    app.getByRole("button", { name: matchReplay.controls.next }),
  );
  expect(await app.findByText(/^1 \/ 4/)).toBeVisible();
  expect(fetchWeb).toHaveBeenCalledTimes(reads);
});
test("Darajo opens a public profile and fetches the selected chart window", async () => {
  const { username } = responseFixtures.profile.profile;
  const profilePath = "/api/v1/players/" + username;
  const fetchWeb = jest.fn(async (path: string) => {
    const url = new URL(path, "https://local.test");
    const bodies: Record<string, unknown> = {
      "/api/v1/leaderboard": responseFixtures.leaderboard,
      "/api/v1/leaderboard/me": { status: "signedOut", account: null },
      "/api/v1/leaderboard/active": {
        ...responseFixtures.mostActive,
        rows: [],
      },
      [profilePath]: {
        ...responseFixtures.profile,
        ratingHistory: {
          ...responseFixtures.profile.ratingHistory,
          days: Number(url.searchParams.get("days")),
        },
      },
    };
    if (!(url.pathname in bodies)) throw Error("Unexpected records read");
    return new Response(JSON.stringify(bodies[url.pathname]), { status: 200 });
  });
  const app = await openWithFetch("/leaderboard", fetchWeb);
  await fireEvent.press(await app.findByText("@" + username));
  expect(await app.findByText(profile.overview.title)).toBeVisible();
  expect(app.getPathname()).toBe("/u/" + username);
  await fireEvent.press(
    app.getByRole("button", { name: profile.ratingHistory.window[7] }),
  );
  expect(fetchWeb).toHaveBeenCalledWith(profilePath + "?days=7");
  expect(app.queryByText(profile.matches.history)).toBeNull();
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
