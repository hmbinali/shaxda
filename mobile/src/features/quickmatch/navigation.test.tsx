import { act, fireEvent, renderRouter } from "expo-router/testing-library";
import { router } from "expo-router";
import { quickMatch } from "@shaxda/i18n/quick-match";
import TabLayout from "../../../app/(tabs)/_layout";
import Ciyaar from "../../../app/(tabs)/index";
import QuickMatchRoute from "../../../app/quickmatch";
import { loadQueueEntry, quickMatchClient } from "./runtime";

jest.mock("@react-native-async-storage/async-storage", () =>
  jest.requireActual(
    "@react-native-async-storage/async-storage/jest/async-storage-mock",
  ),
);
jest.mock("@/features/learn/progress", () => ({
  shouldOfferTutorial: jest.fn(async () => false),
}));
jest.mock("./runtime", () => ({
  loadQueueEntry: jest.fn(),
  quickMatchClient: {
    subscribe: () => () => {},
    snapshot: () => mockIdle,
    leave: jest.fn(),
    start: jest.fn(),
  },
}));
const mockIdle = { state: "idle" };

test("Ciyaar opens the disclosure and back releases the search before re-entry", async () => {
  const ticket = jest.fn();
  jest.mocked(loadQueueEntry).mockResolvedValue({ kind: "eligible", ticket });
  const app = await renderRouter({
    "(tabs)/_layout": TabLayout,
    "(tabs)/index": Ciyaar,
    "(tabs)/leaderboard": () => null,
    "(tabs)/account": () => null,
    quickmatch: QuickMatchRoute,
  });
  await fireEvent.press(app.getByTestId("home-quickmatch"));
  expect(app.getPathname()).toBe("/quickmatch");
  expect(await app.findByTestId("quickmatch-disclosure")).toBeVisible();
  expect(quickMatchClient.start).not.toHaveBeenCalled();
  await fireEvent.press(app.getByTestId("quickmatch-start"));
  expect(quickMatchClient.start).toHaveBeenCalledWith(ticket);
  await act(() => router.back());
  expect(app.getPathname()).toBe("/");
  expect(quickMatchClient.leave).toHaveBeenCalled();
  jest.mocked(loadQueueEntry).mockResolvedValue({ kind: "signedOut" });
  await fireEvent.press(app.getByTestId("home-quickmatch"));
  expect(app.getPathname()).toBe("/quickmatch");
  expect(await app.findByText(quickMatch.accountNeeded)).toBeVisible();
  expect(app.queryByTestId("quickmatch-start")).toBeNull();
});
