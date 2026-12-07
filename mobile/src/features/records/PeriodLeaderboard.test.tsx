import { messages, siteContent } from "@shaxda/i18n";
import { leaderboard } from "@shaxda/i18n/records";
import {
  periodBoardStateHeader,
  responseFixtures as f,
} from "@shaxda/shared/api";
import { act, fireEvent, render } from "@testing-library/react-native";
import type { ReactNode } from "react";
import LeaderboardScreen from "./LeaderboardScreen";
import type { Period, RecordsTransport } from "./client";
import { fixtureTransport } from "./fixtures";
import { RecordsProvider } from "./resource";
import { liveFixtureClient } from "./testing/fixtureFetch";

jest.mock("expo-router", () => ({
  Link: ({ children }: { children: ReactNode }) => children,
}));

const so = siteContent.so;
const { board, points } = so.progression;
async function open(transport: RecordsTransport) {
  const screen = await render(
    <RecordsProvider client={liveFixtureClient(transport)}>
      <LeaderboardScreen />
    </RecordsProvider>,
  );
  const button = (filter: Period | "all") =>
    screen.getByRole("button", { name: board.filter[filter] });
  return {
    screen,
    button,
    select: (filter: Period | "all") => fireEvent.press(button(filter)),
  };
}

test("Guud opens first; each period shows the public rank and the owner's private totals", async () => {
  const fixture = fixtureTransport();
  const transport = jest.fn<
    ReturnType<RecordsTransport>,
    Parameters<RecordsTransport>
  >(async (request) => {
    if (request.endpoint.id === "ownerPeriodPoints") {
      return {
        status: 200,
        body: {
          ...f.ownerPeriodPoints,
          dhibco: 12,
          games: 5,
          futureField: true,
        },
      };
    }
    return fixture(request);
  });
  const { screen, button, select } = await open(transport);
  expect(button("all")).toBeSelected();
  for (const kind of ["day", "week", "month"] as const) {
    await select(kind);
    expect(button(kind)).toBeSelected();
    expect(await screen.findByText(board.heading[kind])).toBeVisible();
    expect(screen.getByText(board.yourPlace)).toBeVisible();
    expect(screen.getAllByText("#1")).toHaveLength(2);
    expect(
      screen.getByText("@" + f.leaderboardMe.account.username),
    ).toBeVisible();
    expect(
      screen.getByText(so.progression.title[f.periodBoard.rows[0].title]),
    ).toBeVisible();
    expect(screen.getAllByText(points.label)).toHaveLength(2);
    expect(
      screen.getByText(String(f.periodBoard.rows[0].dhibco)),
    ).toBeVisible();
    expect(screen.getByText("12")).toBeVisible();
    expect(screen.getByText("5")).toBeVisible();
    expect(screen.queryByText(leaderboard.active.title)).toBeNull();
  }
  await select("all");
  expect(await screen.findByText(leaderboard.active.title)).toBeVisible();
  const paths = transport.mock.calls.map(([r]) => r.path);
  expect(
    paths.filter((path) => path.startsWith("/api/v1/leaderboard/points/me")),
  ).toEqual(
    ["day", "week", "month"].map(
      (kind) => "/api/v1/leaderboard/points/me?period=" + kind,
    ),
  );
  for (const kind of ["day", "week", "month"]) {
    expect(paths).toContain("/api/v1/leaderboard/points?period=" + kind);
  }
});

test("an empty period still shows zero private totals without assigning an all-time rank", async () => {
  const fixture = fixtureTransport();
  const { screen, select } = await open(async (request) => {
    if (request.endpoint.id === "periodBoard")
      return { status: 200, body: { ...f.periodBoard, rows: [] } };
    if (request.endpoint.id === "ownerPeriodPoints")
      return { status: 200, body: { dhibco: 0, games: 0 } };
    return fixture(request);
  });
  await select("day");
  expect(await screen.findByText(board.empty)).toBeVisible();
  expect(screen.getByText(board.yourPlace)).toBeVisible();
  expect(screen.getAllByText("0")).toHaveLength(2);
  expect(screen.queryByText(/^#\d+$/)).toBeNull();
});

test("an owner outside the period list sees their points and games without a rank", async () => {
  const fixture = fixtureTransport();
  const { screen, select } = await open(async (request) => {
    if (request.endpoint.id === "periodBoard")
      return { status: 200, body: f.periodBoard };
    if (request.endpoint.id === "ownerPeriodPoints")
      return { status: 200, body: { dhibco: 9, games: 4 } };
    return fixture(request);
  });
  await select("day");
  expect(screen.getByText("@" + f.periodBoard.rows[0].username)).toBeVisible();
  expect(screen.getAllByText(/^#\d+$/)).toHaveLength(1);
  expect(screen.getByText(board.yourPlace)).toBeVisible();
  expect(screen.getByText("9")).toBeVisible();
  expect(screen.getByText("4")).toBeVisible();
});

test("a signed-out viewer sees the last published rows and the R3 update note without a private read", async () => {
  const guest = fixtureTransport("signedOut");
  const transport = jest.fn<
    ReturnType<RecordsTransport>,
    Parameters<RecordsTransport>
  >(async (request) => ({
    ...(await guest(request)),
    headers: new Headers({ [periodBoardStateHeader]: "ratings-updating" }),
  }));
  const { screen, select } = await open(transport);
  await select("week");
  expect(await screen.findByText(leaderboard.maintenance)).toBeVisible();
  expect(screen.getByText("#1")).toBeVisible();
  expect(screen.queryByText(board.yourPlace)).toBeNull();
  expect(
    transport.mock.calls.some(([r]) => r.endpoint.id === "ownerPeriodPoints"),
  ).toBe(false);
});

test.each(["public", "owner"] as const)(
  "%s kill switch leaves only Guud with its working all-time board",
  async (source) => {
    const fixture = fixtureTransport(
      source === "public" ? "signedOut" : "owner",
    );
    const { screen, button, select } = await open(async (request) => {
      if (source === "public" && request.endpoint.id === "periodBoard") {
        return {
          status: 200,
          headers: new Headers({ [periodBoardStateHeader]: "disabled" }),
          body: { ...f.periodBoard, rows: [] },
        };
      }
      if (source === "owner" && request.endpoint.id === "ownerPeriodPoints")
        return {
          status: 403,
          body: { error: { code: "progressionDisabled" } },
        };
      return fixture(request);
    });
    if (source === "owner") await select("month");
    expect(button("all")).toBeSelected();
    for (const kind of ["day", "week", "month"] as const) {
      expect(
        screen.queryByRole("button", { name: board.filter[kind] }),
      ).toBeNull();
    }
    expect(await screen.findByText(leaderboard.intro)).toBeVisible();
    expect(screen.queryByText(board.empty)).toBeNull();
    await fireEvent.press(screen.getByTestId("next-ranked-page"));
    expect(await screen.findByText(leaderboard.endOfList)).toBeVisible();
  },
);

test.each(["periodBoard", "ownerPeriodPoints"])(
  "an invalid %s response shows a retryable error",
  async (endpoint) => {
    const fixture = fixtureTransport();
    let invalid = true;
    const { screen, select } = await open(async (request) => {
      if (invalid && request.endpoint.id === endpoint) {
        const body =
          endpoint === "periodBoard"
            ? { ...f.periodBoard, rows: [{}] }
            : { ...f.ownerPeriodPoints, games: -1 };
        return { status: 200, body };
      }
      return fixture(request);
    });
    await select("day");
    expect(
      await screen.findByText(
        endpoint === "periodBoard"
          ? so.errorPage.unexpected.description
          : leaderboard.me.error,
      ),
    ).toBeVisible();
    expect(screen.queryByText(board.empty)).toBeNull();
    invalid = false;
    await fireEvent.press(
      screen.getByRole("button", {
        name: messages.so.onlineGame.identity.retry,
      }),
    );
    expect(await screen.findAllByText("#1")).toHaveLength(2);
  },
);

test("switching while the week loads keeps the month's rows and update state", async () => {
  const guest = fixtureTransport("signedOut");
  let finishWeek!: () => void;
  const { screen, select, button } = await open(async (request) => {
    const response = await guest(request);
    if (
      request.endpoint.id === "periodBoard" &&
      request.query.period === "week"
    ) {
      await new Promise<void>((resolve) => {
        finishWeek = resolve;
      });
      return {
        ...response,
        headers: new Headers({ [periodBoardStateHeader]: "ratings-updating" }),
      };
    }
    return response;
  });
  await select("week");
  expect(screen.getByText(messages.so.onlineGame.form.busy)).toBeVisible();
  await select("month");
  await act(async () => finishWeek());
  expect(button("month")).toBeSelected();
  expect(screen.getByText(board.heading.month)).toBeVisible();
  expect(screen.queryByText(leaderboard.maintenance)).toBeNull();
  expect(screen.getByText("#1")).toBeVisible();
});
