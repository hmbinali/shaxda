import { act, fireEvent, render } from "@testing-library/react-native";
import { AppState, Share, type AppStateStatus } from "react-native";
import { responseFixtures as f } from "@shaxda/shared/api";
import { Board, type BoardProps } from "@/board";
import { RecordsProvider } from "./resource";
import { createRecordsClient } from "./client";
import { fixtureTransport } from "./fixtures";
import { ReplayScreen, readPosition } from "./ReplayScreen";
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
test.each([
  ["002", 2],
  ["200", 4],
  ["-1", 0],
  ["1.5", 0],
  ["5e4", 0],
  ["9007199254740992", 0],
  [["2", "3"], 2],
  [undefined, 0],
] as const)("reads position %p", (raw, expected) =>
  expect(
    readPosition(
      Array.isArray(raw) ? [...raw] : (raw as string | undefined),
      4,
    ),
  ).toBe(expected),
);
test("positions are local, silent on open and jumps, with fresh forward cues after stepping back", async () => {
  const transport = jest.fn(fixtureTransport("signedOut"));
  const client = createRecordsClient(transport);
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
  const share = jest
    .spyOn(Share, "share")
    .mockResolvedValue({ action: "sharedAction", activityType: undefined });
  await fireEvent.press(screen.getByTestId("share-match"));
  expect(share).toHaveBeenCalledWith({
    message: "https://shaxda.app/match/" + id + "?a=2",
  });
  await fireEvent.press(screen.getByText(gameCopy.controls.soundOn));
  await fireEvent.press(screen.getByText("▶"));
  expect(board()).toMatchObject({
    muted: false,
    lastAction: { action: { type: "place", point: "I1" } },
  });
  const nonce = board().lastAction!.nonce;
  await fireEvent.press(screen.getByText("◀"));
  expect(board().lastAction).toBeNull();
  await fireEvent.press(screen.getByText("▶"));
  expect(board().lastAction!.nonce).toBeGreaterThan(nonce);
  await fireEvent.press(screen.getByText("▶|"));
  expect(board().lastAction).toBeNull();
  expect(board().state.phase).toBe("gameOver");
  await fireEvent.press(screen.getByText("|◀"));
  expect(board().lastAction).toBeNull();
  expect(board().state.phase).toBe("placement");
  await fireEvent(screen.getByText("▶"), "keyDown", {
    nativeEvent: { key: "ArrowRight" },
    stopPropagation: jest.fn(),
  });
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
    const screen = await render(<ReplayScreen id={id} a="99" />);
    await fireEvent.press(screen.getByText("2×"));
    await fireEvent.press(screen.getByText(so.progression.tabs.play));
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
