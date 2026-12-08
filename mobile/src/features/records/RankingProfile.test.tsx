import { messages } from "@shaxda/i18n";
import { fireEvent, render } from "@testing-library/react-native";
import { responseFixtures as f } from "@shaxda/shared/api";
import { useState, type ReactNode } from "react";
import {
  leaderboard as leaderboardEndpoint,
  profile as profileEndpoint,
  type RecordsTransport,
} from "./client";
import { RecordsProvider } from "./resource";
import { liveFixtureClient } from "./testing/fixtureFetch";
import { fixtureTransport } from "./fixtures";
import LeaderboardScreen from "./LeaderboardScreen";
import { ProfileScreen } from "./ProfileScreen";
import { formatLocalDateTime, so } from "./ui";
import { appRecords } from "@shaxda/i18n/app-records";
import { quickMatch } from "@shaxda/i18n/quick-match";
import { leaderboard, profile } from "@shaxda/i18n/records";
jest.mock("expo-router", () => ({
  Link: ({ children }: { children: ReactNode }) => children,
}));
const username = f.profile.profile.username;
function ProfileFixture({ initialDays }: { initialDays: 7 | 30 | 90 }) {
  const [days, setDays] = useState(initialDays);
  return (
    <ProfileScreen username={username} days={days} onDaysChange={setDays} />
  );
}
function show(element: ReactNode, transport: RecordsTransport) {
  return render(
    <RecordsProvider client={liveFixtureClient(transport)}>
      {element}
    </RecordsProvider>,
  );
}
test("public ranks page independently of the private standing and weekly activity", async () => {
  const transport = jest.fn(fixtureTransport("signedOut"));
  const screen = await show(<LeaderboardScreen />, transport);
  expect(
    screen.getByRole("header", { name: so.progression.tabs.rank }),
  ).toBeVisible();
  expect(await screen.findByText(so.pages.login.title)).toBeVisible();
  expect(screen.getByText(leaderboard.me.signedOut)).toBeVisible();
  expect(screen.getByText(leaderboard.active.note)).toBeVisible();
  expect(screen.getByText("#1")).toBeVisible();
  await fireEvent.press(screen.getByTestId("next-ranked-page"));
  expect(await screen.findByText("#2")).toBeVisible();
  const firstPageIndex = transport.mock.calls.findIndex(
    ([r]) => r.endpoint.id === "leaderboard",
  );
  const firstPage = await transport.mock.results[firstPageIndex].value;
  expect(transport.mock.lastCall![0].query).toEqual({
    limit: 50,
    cursor: leaderboardEndpoint.read.parse(firstPage.body).nextCursor,
  });
  expect(transport.mock.calls.map(([r]) => r.endpoint.id).sort()).toEqual([
    "leaderboard",
    "leaderboard",
    "leaderboardMe",
    "mostActive",
    "periodBoard",
  ]);
});
test("profile changes the window and displays a private comparison from the viewer side", async () => {
  const transport = jest.fn(fixtureTransport("opponent"));
  const screen = await show(<ProfileFixture initialDays={30} />, transport);
  expect(
    await screen.findByText(so.progression.title[f.profile.title], {
      exact: false,
    }),
  ).toBeVisible();
  expect(screen.queryByText(profile.matches.history)).toBeNull();
  expect(
    screen.getByText(profile.headToHead.rating.below.replace("{n}", "70")),
  ).toBeVisible();
  const label = profile.ratingHistory.window[90];
  await fireEvent.press(screen.getByRole("button", { name: label }));
  expect(transport.mock.lastCall![0].query.days).toBe(90);
});
test("owner sees full history and a section failure never implies zero meetings", async () => {
  const view = await show(
    <ProfileFixture initialDays={7} />,
    fixtureTransport(),
  );
  expect(await view.findByText(profile.matches.history)).toBeVisible();
  await view.unmount();
  const failed = await show(<ProfileFixture initialDays={7} />, async () => ({
    status: 200,
    body: {
      ...f.profile,
      headToHead: { kind: "unavailable" },
      ratingHistory: { kind: "unavailable" },
    },
  }));
  expect(await failed.findByText(profile.headToHead.unavailable)).toBeVisible();
  expect(failed.getByText(profile.ratingHistory.unavailable)).toBeVisible();
  expect(failed.queryByText(profile.headToHead.empty)).toBeNull();
  expect(failed.queryByText(profile.matches.history)).toBeNull();
});

test.each([true, false])(
  "an unrated profile is one line, with a way to play for its owner (owner: %s)",
  async (isOwner) => {
    const screen = await show(<ProfileFixture initialDays={7} />, async () => ({
      status: 200,
      body: {
        ...f.profile,
        isOwner,
        record: { kind: "notRated" },
        matches: [],
        stats: { kind: "none" },
        headToHead: null,
        ratingHistory: { kind: "notRated" },
      },
    }));
    expect(await screen.findByText(profile.overview.notRated)).toBeVisible();
    for (const text of [
      profile.overview.explainer,
      profile.overview.notRatedBody,
      profile.matches.title,
      profile.matches.empty,
    ])
      expect(screen.queryByText(text)).toBeNull();
    const count = isOwner ? 1 : 0;
    expect(
      screen.queryAllByRole("link", { name: quickMatch.start }),
    ).toHaveLength(count);
    expect(screen.queryAllByText(profile.matches.history)).toHaveLength(count);
  },
);

test("a new player sees progress to ten rated games and a way to play before the empty board and its rule", async () => {
  const reasons = [
    "tooFewGames",
    "provisional",
    "inactive",
    "excluded",
  ] as const;
  const fixture = fixtureTransport("unrelated");
  const screen = await show(<LeaderboardScreen />, async (request) => {
    if (request.endpoint.id === "leaderboard")
      return {
        status: 200,
        body: { ...f.leaderboard, rows: [], maintenance: true },
      };
    if (request.endpoint.id === "leaderboardMe")
      return {
        status: 200,
        body: {
          ...f.leaderboardMe,
          maintenance: true,
          standing: {
            kind: "unranked",
            ratedGames: 2,
            rating: 1460,
            provisional: true,
            reasons,
          },
        },
      };
    return fixture(request);
  });
  expect(await screen.findByText(leaderboard.empty.title)).toBeVisible();
  // Two reads report maintenance; the page says it once.
  expect(screen.getByText(leaderboard.maintenance)).toBeVisible();
  expect(screen.getByText("2 / 10")).toBeVisible();
  // The bar is decoration for a screen reader; the words carry the value.
  expect(
    screen.getByTestId("progress-fill", { includeHiddenElements: true }),
  ).toHaveStyle({ width: "20%" });
  expect(screen.getByRole("link", { name: quickMatch.start })).toBeVisible();
  // Too few games is the progress bar; the other reasons stay in words.
  const expected = reasons
    .slice(1)
    .map((reason) => leaderboard.me.reasons[reason]);
  const rendered = screen.getAllByText(new RegExp(expected.join("|")));
  expect(rendered.map((row) => row.props.children)).toEqual(expected);
  expect(screen.queryByText(/10 ayaa loo baahan yahay/)).toBeNull();
  expect(screen.queryByText("#1")).toBeNull();
  // The update time appears once, in the phone's time zone.
  expect(
    screen.getByText(
      appRecords.leaderboard.updatedAt.replace(
        "{time}",
        formatLocalDateTime(f.leaderboard.asOf),
      ),
    ),
  ).toBeVisible();
  expect(screen.queryByText(/UTC/)).toBeNull();
  // The page leads with the player and the board; the rule is small print.
  const page = JSON.stringify(screen.toJSON());
  const order = [
    quickMatch.start,
    leaderboard.empty.title,
    leaderboard.active.title,
    leaderboard.intro,
  ].map((text) => page.indexOf(text));
  expect(order).toEqual([...order].sort((a, b) => a - b));
  expect(order[0]).toBeGreaterThan(0);
});

test("a failed Darajo page shows one error with one retry", async () => {
  const fixture = fixtureTransport();
  let down = true;
  const screen = await show(<LeaderboardScreen />, async (request) =>
    down && request.endpoint.id !== "periodBoard"
      ? { status: 503, body: { error: { code: "service-unavailable" } } }
      : fixture(request),
  );
  expect(
    await screen.findByText(so.errorPage.unexpected.description),
  ).toBeVisible();
  expect(screen.queryByText(leaderboard.me.title)).toBeNull();
  expect(screen.queryByText(leaderboard.active.title)).toBeNull();
  down = false;
  // getByRole throws when a second retry button is on the page.
  await fireEvent.press(
    screen.getByRole("button", { name: messages.so.onlineGame.identity.retry }),
  );
  expect(await screen.findByText(leaderboard.active.title)).toBeVisible();
  expect(screen.getAllByText("#1").length).toBeGreaterThan(0);
  expect(screen.queryByText(so.errorPage.unexpected.description)).toBeNull();
});

test("the lifetime peak is marked only inside the window and the drawn events have a text alternative", async () => {
  const view = (inWindow: boolean) =>
    show(<ProfileFixture initialDays={7} />, async () => ({
      status: 200,
      body: {
        ...f.profile,
        ratingHistory: {
          ...f.profile.ratingHistory,
          peak: { ...f.profile.ratingHistory.peak, inWindow },
          points: f.profile.ratingHistory.points.map((point) => ({
            ...point,
            peak: inWindow,
          })),
        },
      },
    }));
  const inside = await view(true);
  expect(
    await inside.findByRole("image", {
      name: new RegExp(profile.ratingHistory.title),
    }),
  ).toBeVisible();
  expect(inside.getByText(/^◆ /)).toBeVisible();
  expect(
    inside.getByText(profile.stats.incomplete.replace("{n}", "2")),
  ).toBeVisible();
  await inside.unmount();
  const outside = await view(false);
  expect(
    outside.getByText(profile.ratingHistory.peakCaption.split("{rating}")[0], {
      exact: false,
    }),
  ).toBeVisible();
  expect(outside.queryByText(/^◆ /)).toBeNull();
});

test("public matches keep every rating decision and only a counted match gets a change in words", async () => {
  const kinds = [
    "processed",
    "pending",
    "held",
    "notCounted",
    "removed",
  ] as const;
  const matches = Array.from({ length: 10 }, (_, i) => {
    const kind = kinds[i % kinds.length];
    const matchId = f.matchDetail.match.id.slice(0, -1) + "ABCDEFGHJK"[i];
    return {
      ...f.profile.matches[0],
      matchId,
      href: "/match/" + matchId,
      endedAt: f.profile.matches[0].endedAt - 1000 * i,
      rating: kind === "processed" ? { kind, delta: 3 } : { kind },
      corrected: i === 0,
    };
  });
  const screen = await show(<ProfileFixture initialDays={7} />, async () => ({
    status: 200,
    body: {
      ...f.profile,
      title: undefined,
      equipped: undefined,
      level: undefined,
      dhibco: undefined,
      matches,
    },
  }));
  expect(await screen.findByText(profile.matches.title)).toBeVisible();
  expect(
    screen.getAllByText(profile.matches.rating.up.replace("{n}", "3")),
  ).toHaveLength(2);
  for (const kind of ["pending", "held", "notCounted", "removed"] as const)
    expect(
      screen.getAllByText(messages.so.ratedPlay.status[kind]),
    ).toHaveLength(2);
  expect(screen.getByText(so.rating.corrected)).toBeVisible();
  expect(screen.queryByText(so.progression.points.label)).toBeNull();
  expect(
    screen.queryByText(so.progression.title[f.profile.title], { exact: false }),
  ).toBeNull();
});

test("no shared games and an empty chart keep the private rating explanation and lifetime peak", async () => {
  const chart = f.profile.ratingHistory;
  const other = await liveFixtureClient(fixtureTransport("unrelated"))(
    profileEndpoint,
    { params: { username } },
  );
  const screen = await show(<ProfileFixture initialDays={7} />, async () => ({
    status: 200,
    body: {
      ...other,
      ratingHistory: {
        ...chart,
        points: [],
        games: 0,
        start: null,
        high: null,
        low: null,
        peak: { ...chart.peak, inWindow: false },
      },
    },
  }));
  expect(await screen.findByText(profile.headToHead.empty)).toBeVisible();
  expect(screen.getByText(profile.headToHead.privacy)).toBeVisible();
  expect(screen.getByText(profile.headToHead.rating.unavailable)).toBeVisible();
  expect(screen.getByText(profile.ratingHistory.empty)).toBeVisible();
  expect(screen.queryByRole("image")).toBeNull();
});
