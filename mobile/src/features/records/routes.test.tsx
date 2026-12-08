import { quickMatch } from "@shaxda/i18n/quick-match";
import { matchReplay, profile } from "@shaxda/i18n/records";
import { friendlyMatchFixture, responseFixtures } from "@shaxda/shared/api";
import { fireEvent, renderRouter } from "expo-router/testing-library";
import { Slot } from "expo-router";
import { RecordsSession } from "@/navigation/RecordsSession";
import { setAuthTokenSource } from "@/net/session";
import { webOrigin } from "@/net/origins";
import { fixtureTransport, type FixtureViewer } from "./fixtures";
import { fixtureFetch } from "./testing/fixtureFetch";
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
  _layout: () => (
    <RecordsSession>
      <Slot />
    </RecordsSession>
  ),
  history: HistoryRoute,
  "match/[id]/index": MatchRoute,
  "match/[id]/replay": ReplayRoute,
  "u/[username]": ProfileRoute,
  leaderboard: LeaderboardRoute,
  quickmatch: () => <Text>{quickMatch.title}</Text>,
  "+not-found": () => <Text>{routeTitles["+not-found"]}</Text>,
};
const id = responseFixtures.matchDetail.match.id;

afterEach(() => {
  setAuthTokenSource(null);
  jest.restoreAllMocks();
});

async function openRecords(
  initialUrl: string,
  signedIn = false,
  member: FixtureViewer = "owner",
) {
  if (signedIn)
    setAuthTokenSource({
      getToken: async () => "fixture-session",
      clear: jest.fn(),
    });

  const guest = fixtureFetch(fixtureTransport("signedOut"));
  const owner = fixtureFetch(fixtureTransport(member));
  const request = jest
    .spyOn(globalThis, "fetch")
    .mockImplementation(async (input, init) => {
      const url = new URL(String(input));
      if (
        url.origin !== webOrigin() ||
        init?.method !== "GET" ||
        init.body !== undefined
      )
        throw new Error("Unexpected records request");
      const authorization = new Headers(init.headers).get("Authorization");
      const path = url.pathname + url.search;
      if (authorization === null) return guest(path);
      if (authorization === "Bearer fixture-session") return owner(path);
      throw new Error("Unexpected records credentials");
    });
  const app = await renderRouter(routes, { initialUrl });
  return { app, request };
}

test("opens an owner's saved game and steps into its native replay via the route links", async () => {
  const { app, request } = await openRecords("/history", true);
  await fireEvent.press(await app.findByText(historyCopy.row.view));
  expect(await app.findByText(matchCopy.details.duration)).toBeVisible();
  expect(app.getPathname()).toBe("/match/" + id);
  await fireEvent.press(app.getByText(matchReplay.title));
  expect(await app.findByText(/^0 \/ 4/)).toBeVisible();
  expect(app.getPathname()).toBe("/match/" + id + "/replay");
  const reads = request.mock.calls.length;
  await fireEvent.press(
    app.getByRole("button", { name: matchReplay.controls.next }),
  );
  expect(await app.findByText(/^1 \/ 4/)).toBeVisible();
  expect(request).toHaveBeenCalledTimes(reads);
});
test.each(["/history", "/leaderboard"])(
  "a new account's empty %s leads to quick match through a native link",
  async (url) => {
    const { app } = await openRecords(url, true, "unrelated");
    await fireEvent.press(
      await app.findByRole("link", { name: quickMatch.start }),
    );
    expect(await app.findByText(quickMatch.title)).toBeVisible();
    expect(app.getPathname()).toBe("/quickmatch");
  },
);
test("Darajo opens a public profile and fetches the selected chart window", async () => {
  const { username } = responseFixtures.profile.profile;
  const profilePath = "/api/v1/players/" + username;
  const { app, request } = await openRecords("/leaderboard");
  const links = await app.findAllByText("@" + username);
  await fireEvent.press(links[0]);
  expect(await app.findByText(profile.overview.title)).toBeVisible();
  expect(app.getPathname()).toBe("/u/" + username);
  for (const days of [7, 90, 30] as const) {
    const window = profile.ratingHistory.window[days];
    await fireEvent.press(app.getByRole("button", { name: window }));
    expect(app.getByRole("button", { name: window })).toBeSelected();
    expect(request).toHaveBeenLastCalledWith(
      webOrigin() + profilePath + "?days=" + days,
      expect.objectContaining({
        method: "GET",
        credentials: "omit",
        headers: { Accept: "application/json" },
      }),
    );
  }
  expect(app.queryByText(profile.headToHead.privacy)).toBeNull();
  expect(app.queryByText(profile.matches.history)).toBeNull();
});

test("opens the universal match link at the requested position", async () => {
  const { app } = await openRecords("/match/" + id + "?a=200");
  expect(await app.findByText(/^4 \/ 4/)).toBeVisible();
});
test("invalid identifiers retain the shared not-found route", async () => {
  const { app, request } = await openRecords("/match/invalid");
  expect(await app.findByText(routeTitles["+not-found"])).toBeVisible();
  expect(request).not.toHaveBeenCalled();
});

test.each([friendlyMatchFixture.match.id, id.slice(0, -2) + "99"])(
  "a signed-out viewer gets the same not-found route for private or missing replay %s",
  async (matchId) => {
    const { app, request } = await openRecords("/match/" + matchId + "?a=1");
    expect(await app.findByText(routeTitles["+not-found"])).toBeVisible();
    expect(request).toHaveBeenCalledTimes(1);
    expect(app.queryByTestId("replay-play")).toBeNull();
  },
);
