import { act, fireEvent, render } from "@testing-library/react-native";
import { AppState, Share, type AppStateStatus } from "react-native";
import { responseFixtures as f } from "@shaxda/shared/api";
import { Board, type BoardProps } from "@/board";
import { RecordsProvider } from "./resource";
import { liveFixtureClient } from "./testing/fixtureFetch";
import { fixtureTransport } from "./fixtures";
import { matchReplay } from "@shaxda/i18n/records";
import { ReplayScreen } from "./ReplayScreen";
import { gameCopy, so } from "./ui";
jest.mock("@/board", () => ({ Board: jest.fn(() => null) }));
jest.mock("expo-router", () => ({
  Link: ({ children }: { children: unknown }) => children,
  useFocusEffect: (effect: () => () => void) =>
    jest.requireActual("react").useEffect(effect, [effect]),
}));
const id = f.matchDetail.match.id;
function board(): BoardProps {
  return jest.mocked(Board).mock.lastCall![0];
}
test("positions are local, silent on open and jumps, with fresh forward cues after stepping back", async () => {
  const transport = jest.fn(fixtureTransport("signedOut"));
  const client = liveFixtureClient(transport);
  const screen = await render(
    <RecordsProvider client={client}>
      <ReplayScreen id={id} a="2" />
    </RecordsProvider>,
  );
  expect(board()).toMatchObject({
    interactive: false,
    selected: null,
    muted: true,
    lastAction: null,
  });
  expect(
    screen.getByLabelText(
      new RegExp(
        "^" +
          matchReplay.counter
            .replace("{position}", "2")
            .replace("{total}", "4"),
      ),
    ),
  ).toBeVisible();
  const share = jest
    .spyOn(Share, "share")
    .mockResolvedValue({ action: "sharedAction", activityType: undefined });
  await fireEvent.press(screen.getByTestId("share-match"));
  expect(share).toHaveBeenCalledWith({
    message: "https://shaxda.app/match/" + id + "?a=2",
  });
  await fireEvent.press(screen.getByText(gameCopy.controls.soundOn));
  const next = screen.getByTestId("replay-next");
  expect(next).toHaveAccessibleName(matchReplay.controls.next);
  await fireEvent.press(next);
  expect(board()).toMatchObject({
    muted: false,
    lastAction: { action: { type: "place", point: "I1" } },
  });
  const nonce = board().lastAction!.nonce;
  const previous = screen.getByTestId("replay-previous");
  expect(previous).toHaveAccessibleName(matchReplay.controls.previous);
  await fireEvent.press(previous);
  expect(board().lastAction).toBeNull();
  await fireEvent.press(
    screen.getByRole("button", { name: matchReplay.controls.next }),
  );
  expect(board().lastAction!.nonce).toBeGreaterThan(nonce);
  await fireEvent.press(screen.getByText("▶|"));
  expect(board().lastAction).toBeNull();
  expect(board().state.phase).toBe("gameOver");
  await fireEvent.press(screen.getByText("|◀"));
  expect(board().lastAction).toBeNull();
  expect(board().state.phase).toBe("placement");
  await fireEvent.press(screen.getByTestId("share-match"));
  expect(share).toHaveBeenLastCalledWith({
    message: "https://shaxda.app/match/" + id + "?a=0",
  });
  await fireEvent(
    screen.getByRole("button", { name: matchReplay.controls.next }),
    "keyDown",
    {
      nativeEvent: { key: "ArrowRight" },
      stopPropagation: jest.fn(),
    },
  );
  expect(board().lastAction?.action.type).toBe("place");
  expect(transport).toHaveBeenCalledTimes(1);
  share.mockRestore();
});
test("autoplay restarts at zero, honors speed and remains paused after backgrounding", async () => {
  jest.useFakeTimers();
  let change: ((s: AppStateStatus) => void) | undefined;
  const listener = jest
    .spyOn(AppState, "addEventListener")
    .mockImplementation((_, fn) => {
      change = fn as typeof change;
      return { remove: jest.fn() };
    });
  try {
    const screen = await render(
      <RecordsProvider client={liveFixtureClient()}>
        <ReplayScreen id={id} a="99" />
      </RecordsProvider>,
    );
    await fireEvent.press(screen.getByText("2×"));
    const play = screen.getByTestId("replay-play");
    expect(play).toHaveAccessibleName(matchReplay.controls.play);
    await fireEvent.press(play);
    expect(play).toHaveAccessibleName(matchReplay.controls.pause);
    await fireEvent.press(play);
    await act(async () => jest.advanceTimersByTime(1000));
    expect(board().lastAction).toBeNull();
    expect(play).toHaveAccessibleName(matchReplay.controls.play);
    await fireEvent.press(play);
    expect(board().lastAction).toBeNull();
    await act(async () => jest.advanceTimersByTime(499));
    expect(board().lastAction).toBeNull();
    await act(async () => jest.advanceTimersByTime(1));
    expect(board().lastAction?.action).toMatchObject({
      type: "place",
      point: "O1",
    });
    await act(async () => change?.("background"));
    await act(async () => change?.("active"));
    await act(async () => jest.advanceTimersByTime(5000));
    expect(board().lastAction?.action).toMatchObject({ point: "O1" });
    expect(screen.getByText(so.progression.tabs.play)).toBeVisible();
  } finally {
    listener.mockRestore();
    jest.useRealTimers();
  }
});

test("a legal replay that disagrees with its ledger shows the recovery link without mounting the board", async () => {
  jest.mocked(Board).mockClear();
  const client = liveFixtureClient(async () => ({
    status: 200,
    body: {
      ...f.matchDetail,
      match: { ...f.matchDetail.match, winnerSeat: "B" },
    },
  }));
  const screen = await render(
    <RecordsProvider client={client}>
      <ReplayScreen id={id} />
    </RecordsProvider>,
  );
  expect(await screen.findByText(matchReplay.unavailable)).toBeVisible();
  expect(screen.getByText(so.pages.match.details.heading)).toBeVisible();
  expect(Board).not.toHaveBeenCalled();
});
