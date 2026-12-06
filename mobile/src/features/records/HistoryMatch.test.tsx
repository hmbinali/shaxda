import { matchStats, matchReplay } from "@shaxda/i18n/records";
import { Redirect } from "expo-router";
import { fireEvent, render } from "@testing-library/react-native";
import {
  responseFixtures as f,
  friendlyMatchFixture,
} from "@shaxda/shared/api";
import { type ReactNode } from "react";
import type { RecordsTransport } from "./client";
import { liveFixtureClient } from "./testing/fixtureFetch";
import { fixtureTransport } from "./fixtures";
import { RecordsProvider } from "./resource";
import HistoryScreen from "./HistoryScreen";
import { MatchScreen } from "./MatchScreen";
import { historyCopy as h, matchCopy as m, so } from "./ui";
jest.mock("expo-router", () => ({
  Redirect: jest.fn(() => null),
  Link: ({ children }: { children: ReactNode }) => children,
}));
const withTransport = (element: ReactNode, transport: RecordsTransport) => (
  <RecordsProvider client={liveFixtureClient(transport)}>
    {element}
  </RecordsProvider>
);

test("an empty history filter retains the unfiltered summary", async () => {
  const screen = await render(
    withTransport(<HistoryScreen />, fixtureTransport()),
  );
  await fireEvent.press(screen.getByText(h.filters.losses));
  expect(screen.getByText(h.emptyFiltered)).toBeVisible();
  expect(screen.getByText(h.summary.caption)).toBeVisible();
});
test("the older history page shows the neutral opponent and a return to page one", async () => {
  const transport = jest.fn(fixtureTransport());
  const screen = await render(withTransport(<HistoryScreen />, transport));
  await fireEvent.press(screen.getByText(h.filters.wins));
  await fireEvent.press(screen.getByText(h.older));
  expect(transport.mock.lastCall![0].query).toEqual({
    cursor: f.history.nextCursor,
    filter: "wins",
    limit: 20,
  });
  expect(screen.getByText(so.neutralMember)).toBeVisible();
  expect(screen.queryByText(h.summary.caption)).toBeNull();
  await fireEvent.press(screen.getByText(h.first));
  expect(transport.mock.lastCall![0].query).toEqual({
    filter: "wins",
    limit: 20,
  });
  expect(screen.getByText(h.summary.caption)).toBeVisible();
});
test("private detail has both seats and a neutral player, shows captures once, and offers no share action", async () => {
  const screen = await render(
    withTransport(
      <MatchScreen id={friendlyMatchFixture.match.id} />,
      fixtureTransport(),
    ),
  );
  expect(await screen.findByText(m.privateNote)).toBeVisible();
  expect(screen.getAllByText(so.neutralMember).length).toBeGreaterThan(0);
  expect(screen.getAllByText(m.details.captures)).toHaveLength(1);
  expect(screen.queryByRole("button", { name: m.share.action })).toBeNull();
});
test("a forbidden friendly read returns the same state as an unknown match and makes no rating request", async () => {
  const transport = jest.fn(fixtureTransport("unrelated"));
  const screen = await render(
    withTransport(
      <MatchScreen id={friendlyMatchFixture.match.id} />,
      transport,
    ),
  );
  expect(jest.mocked(Redirect).mock.lastCall?.[0].href).toBe("/+not-found");
  expect(transport).toHaveBeenCalledTimes(1);
  expect(screen.queryByText(m.details.duration)).toBeNull();
});
test("a ratings read failure leaves the public detail, unavailable stats, and sharing usable", async () => {
  const screen = await render(
    withTransport(
      <MatchScreen id={f.matchDetail.match.id} />,
      async ({ endpoint }) =>
        endpoint.id === "matchDetail"
          ? {
              status: 200,
              body: {
                ...f.matchDetail,
                stats: { kind: "unavailable" },
                replay: { kind: "unavailable" },
              },
            }
          : { status: 503, body: { error: { code: "service-unavailable" } } },
    ),
  );
  expect(
    await screen.findByRole("button", { name: m.share.action }),
  ).toBeVisible();
  expect(screen.getAllByText(m.details.captures)).toHaveLength(2);
  expect(screen.getByText(matchStats.unavailable)).toBeVisible();
  expect(screen.getByText(matchReplay.unavailable)).toBeVisible();
  expect(screen.getByText(so.errorPage.unexpected.description)).toBeVisible();
});
test("a late history response cannot replace a signed-out or empty account", async () => {
  let finish!: (v: { status: number; body: unknown }) => void;
  const slow: RecordsTransport = () =>
    new Promise((resolve) => {
      finish = resolve;
    });
  const screen = await render(withTransport(<HistoryScreen />, slow));
  expect(screen.queryByText(h.summary.caption)).toBeNull();
  await screen.rerender(
    withTransport(<HistoryScreen />, fixtureTransport("signedOut")),
  );
  expect(await screen.findByText(so.pages.login.title)).toBeVisible();
  finish({ status: 200, body: f.history });
  await screen.rerender(
    withTransport(<HistoryScreen />, fixtureTransport("unrelated")),
  );
  expect(
    await screen.findByText(h.empty.title, { exact: false }),
  ).toBeVisible();
  expect(screen.queryByText(h.summary.caption)).toBeNull();
});

test("a comeback is explained once beside the qualified winner", async () => {
  const base = f.matchDetail;
  const screen = await render(
    withTransport(<MatchScreen id={base.match.id} />, async ({ endpoint }) => ({
      status: 200,
      body:
        endpoint.id === "matchRating"
          ? f.matchRating
          : {
              ...base,
              stats: {
                kind: "ok",
                seats: {
                  A: { ...base.stats.seats.A, comeback: true },
                  B: base.stats.seats.B,
                },
              },
            },
    })),
  );
  const winner = base.players.A.participant.profile.username;
  expect(
    await screen.findByText(
      new RegExp("^A · @" + winner + "\\s+" + matchStats.comebackBadge),
    ),
  ).toBeVisible();
  expect(screen.getAllByText(matchStats.comebackHelp)).toHaveLength(1);
  expect(screen.getAllByText(matchStats.captures)).toHaveLength(1);
});
