import { fireEvent, render } from "@testing-library/react-native";
import { responseFixtures as f } from "@shaxda/shared/api";
import { useState, type ReactNode } from "react";
import { createRecordsClient, type RecordsTransport } from "./client";
import { RecordsProvider } from "./resource";
import { fixtureTransport } from "./fixtures";
import LeaderboardScreen from "./LeaderboardScreen";
import { ProfileScreen } from "./ProfileScreen";
import { so, historyCopy as h, dayWindowLabel } from "./ui";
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
    <RecordsProvider client={createRecordsClient(transport)}>
      {element}
    </RecordsProvider>,
  );
}
test("public ranks page independently of the private standing and weekly activity", async () => {
  const transport = jest.fn(fixtureTransport("signedOut"));
  const screen = await show(<LeaderboardScreen />, transport);
  expect(await screen.findByText(so.pages.login.title)).toBeVisible();
  expect(screen.getByText("#1")).toBeVisible();
  await fireEvent.press(screen.getByTestId("next-ranked-page"));
  expect(await screen.findByText("#2")).toBeVisible();
  expect(transport.mock.calls.map(([r]) => r.endpoint.id)).toEqual([
    "leaderboard",
    "leaderboardMe",
    "mostActive",
    "leaderboard",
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
  expect(screen.queryByText(h.title)).toBeNull();
  expect(screen.getByText(/− .* = -70|70 .*hoos/)).toBeVisible();
  const label = dayWindowLabel(90);
  await fireEvent.press(screen.getByRole("button", { name: label }));
  expect(transport.mock.lastCall![0].query.days).toBe(90);
});
test("owner sees full history and a section failure never implies zero meetings", async () => {
  const view = await show(
    <ProfileFixture initialDays={7} />,
    fixtureTransport(),
  );
  expect(await view.findByText(h.title)).toBeVisible();
  await view.unmount();
  const failed = await show(<ProfileFixture initialDays={7} />, async () => ({
    status: 200,
    body: {
      ...f.profile,
      headToHead: { kind: "unavailable" },
      ratingHistory: { kind: "unavailable" },
    },
  }));
  expect(
    await failed.findAllByText(so.errorPage.unexpected.title),
  ).toHaveLength(2);
  expect(failed.queryByText(h.empty.title)).toBeNull();
  expect(failed.queryByText(h.title)).toBeNull();
});
