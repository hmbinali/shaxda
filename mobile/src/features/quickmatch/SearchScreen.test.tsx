import { act, fireEvent, render } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { messages } from "@shaxda/i18n";
import { appLobby } from "@shaxda/i18n/app-lobby";
import { quickMatch as copy } from "@shaxda/i18n/quick-match";
import { theme } from "@/theme";
import { loadQueueEntry, quickMatchClient } from "./runtime";
import type { SearchState } from "./client";
import SearchScreen from "./SearchScreen";

const mockRouter = { push: jest.fn(), dismissTo: jest.fn() };
jest.mock("expo-router", () => ({
  useRouter: () => mockRouter,
  useFocusEffect: (callback: () => () => void) =>
    jest.requireActual("react").useEffect(callback, [callback]),
}));
jest.mock("./runtime", () => ({
  loadQueueEntry: jest.fn(),
  quickMatchClient: {
    subscribe: jest.fn(),
    snapshot: jest.fn(),
    start: jest.fn(),
    cancel: jest.fn(),
    leave: jest.fn(),
  },
}));
const load = jest.mocked(loadQueueEntry);
const snapshot = jest.mocked(quickMatchClient.snapshot);
let notify: () => void;
beforeEach(() => {
  jest.clearAllMocks();
  snapshot.mockReturnValue({ state: "idle" });
  jest.mocked(quickMatchClient.subscribe).mockImplementation((listener) => {
    notify = listener;
    return () => {};
  });
});
async function receive(next: SearchState) {
  await act(() => {
    snapshot.mockReturnValue(next);
    notify();
  });
}
it.each([
  "signedOut",
  "incomplete",
  "disabled",
  "pending",
  "unavailable",
] as const)("hides the entry for %s", async (kind) => {
  load.mockResolvedValue({ kind });
  const view = await render(<SearchScreen />);
  expect(view.queryByText(copy.start)).toBeNull();
  expect(quickMatchClient.start).not.toHaveBeenCalled();
});
it("shows the R2 disclosure before consent and retains the route during a handoff and return", async () => {
  const ticket = jest.fn();
  load.mockResolvedValue({ kind: "eligible", ticket });
  const view = await render(<SearchScreen />);
  expect(view.getByText(copy.alwaysRated)).toBeVisible();
  expect(view.getByText(messages.so.ratedPlay.disclosure.rated)).toBeVisible();
  expect(quickMatchClient.start).not.toHaveBeenCalled();
  await fireEvent.press(view.getByRole("button", { name: copy.start }));
  expect(quickMatchClient.start).toHaveBeenCalledWith(ticket);
  await receive({ v: 1, type: "queueStatus", state: "waiting", joinedAt: 1 });
  expect(view.getByText(copy.searching)).toBeVisible();
  await fireEvent.press(view.getByText(copy.cancel));
  expect(quickMatchClient.cancel).toHaveBeenCalled();
  const matched = {
    state: "matched",
    roomCode: "ABCDEFGH",
    pairId: "AAAAAAAAAAAAAAAAAAAAAA",
  } as const;
  await receive(matched);
  await receive({ ...matched });
  expect(mockRouter.push).toHaveBeenCalledTimes(1);
  expect(mockRouter.push).toHaveBeenCalledWith({
    pathname: "/online",
    params: { room: "ABCDEFGH" },
  });
  await receive({
    v: 1,
    type: "queueStatus",
    state: "waiting",
    joinedAt: 1,
    notice: "opponentNoShow",
  });
  expect(mockRouter.dismissTo).toHaveBeenCalledWith("/quickmatch");
  expect(view.getByText(copy.notices.opponentNoShow)).toBeVisible();
  await receive({ state: "error", code: "futureCode" });
  expect(view.getByText(messages.so.onlineGame.connection.error)).toBeVisible();
  await receive({ state: "error", code: "disclosureOutdated" });
  expect(view.queryByText(copy.start)).toBeNull();
});
const waiting = {
  v: 1,
  type: "queueStatus",
  state: "waiting",
  joinedAt: 1,
} as const;
const fill = (view: Awaited<ReturnType<typeof render>>, testID: string) =>
  StyleSheet.flatten(view.getByTestId(testID).props.style).backgroundColor;
it("starts the search with the dark button and cancels it with a quiet one", async () => {
  load.mockResolvedValue({ kind: "eligible", ticket: jest.fn() });
  const view = await render(<SearchScreen />);
  expect(fill(view, "quickmatch-start")).toBe(theme.palette.walnut);
  await receive(waiting);
  expect(fill(view, "quickmatch-cancel")).toBe(theme.palette.cream);
  await fireEvent.press(view.getByRole("button", { name: copy.cancel }));
  expect(quickMatchClient.cancel).toHaveBeenCalledTimes(1);
});
it("shows how long the search has run, keeps the time through a no-show, and stops with the search", async () => {
  load.mockResolvedValue({ kind: "eligible", ticket: jest.fn() });
  const view = await render(<SearchScreen />);
  expect(view.getByText(copy.start)).toBeVisible();
  expect(view.queryByTestId("quickmatch-elapsed")).toBeNull();
  const tick = (ms: number) =>
    act(async () => {
      jest.advanceTimersByTime(ms);
    });
  jest.useFakeTimers();
  const started = jest.spyOn(globalThis, "setInterval");
  const stopped = jest.spyOn(globalThis, "clearInterval");
  const ticking = () =>
    started.mock.calls.filter(([, ms]) => ms === 1000).length -
    stopped.mock.calls.length;
  try {
    await receive({ state: "connecting" });
    expect(ticking()).toBe(1);
    const elapsed = () => view.getByTestId("quickmatch-elapsed");
    expect(elapsed()).toHaveTextContent("0:00");
    await receive(waiting);
    await tick(7_000);
    expect(view.getByText(copy.searching)).toBeVisible();
    expect(elapsed()).toHaveTextContent("0:07");
    expect(elapsed().props.accessibilityLabel).toBe(
      appLobby.searchElapsed.replace("{time}", "0:07"),
    );
    await tick(58_000);
    expect(elapsed()).toHaveTextContent("1:05");
    // The server keeps the place in the queue after a no-show, so the
    // time keeps counting too.
    await receive({
      state: "matched",
      roomCode: "ABCDEFGH",
      pairId: "AAAAAAAAAAAAAAAAAAAAAA",
    });
    await tick(5_000);
    await receive({ ...waiting, notice: "opponentNoShow" });
    expect(elapsed()).toHaveTextContent("1:10");
    await tick(600_000);
    expect(elapsed()).toHaveTextContent("11:10");

    await receive({ state: "cancelled" });
    expect(view.queryByTestId("quickmatch-elapsed")).toBeNull();
    expect(ticking()).toBe(0);
    // A new search starts from zero.
    await receive(waiting);
    expect(elapsed()).toHaveTextContent("0:00");
    expect(ticking()).toBe(1);
    await view.unmount();
    expect(ticking()).toBe(0);
  } finally {
    started.mockRestore();
    stopped.mockRestore();
    jest.useRealTimers();
  }
});
