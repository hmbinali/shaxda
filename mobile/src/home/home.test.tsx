import AsyncStorage from "@react-native-async-storage/async-storage";
import { fireEvent, renderRouter, within } from "expo-router/testing-library";
import { Text } from "react-native";
import { appGame } from "@shaxda/i18n/app-game";
import { learnOnboarding } from "@shaxda/i18n/learn-onboarding";
import { quickMatch } from "@shaxda/i18n/quick-match";
import { midPlacementFixture } from "@shaxda/shared";
import { saveComputerGame, saveGame } from "@/features/local/savedGame";
import { setAuthTokenSource } from "@/net/session";
import { homeCopy } from "./copy";
import HomeScreen from "./HomeScreen";
import {
  shouldOfferTutorial,
  dismissTutorialOffer,
} from "@/features/learn/progress";

jest.mock("@react-native-async-storage/async-storage", () =>
  jest.requireActual(
    "@react-native-async-storage/async-storage/jest/async-storage-mock",
  ),
);
beforeEach(async () => {
  await AsyncStorage.clear();
  setAuthTokenSource(null);
  jest.mocked(shouldOfferTutorial).mockResolvedValue(true);
});
jest.mock("@/features/learn/progress", () => ({
  shouldOfferTutorial: jest.fn(async () => true),
  dismissTutorialOffer: jest.fn(async () => {}),
  guideProgress: jest.fn(async () => ({ started: false })),
}));
const destination = () => <Text>destination</Text>;
const routes = {
  index: HomeScreen,
  "local/index": destination,
  "local/ai": destination,
  online: destination,
  quickmatch: destination,
  "learn/index": destination,
  "learn/hage": destination,
};
test.each([
  ["local", "/local"],
  ["ai", "/local/ai"],
  ["invite", "/online"],
  ["quickmatch", "/quickmatch"],
  ["learn", "/learn"],
])("opens the %s destination", async (id, path) => {
  const app = await renderRouter(routes);
  await fireEvent.press(app.getByTestId("home-" + id));
  expect(app.getPathname()).toBe(path);
});
test("home offers the tutorial from local state without a network request", async () => {
  const fetch = jest
    .spyOn(global, "fetch")
    .mockRejectedValue(new Error("offline"));
  try {
    const app = await renderRouter(routes);
    expect(await app.findByText(learnOnboarding.offer.skip)).toBeVisible();
    expect(shouldOfferTutorial).toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
    await fireEvent.press(app.getByText(learnOnboarding.offer.start));
    // Starting keeps the offer, so a player who leaves midway can continue.
    expect(dismissTutorialOffer).not.toHaveBeenCalled();
    expect(app.getPathname()).toBe("/learn/hage");
  } finally {
    fetch.mockRestore();
  }
});

test("a guest who is done with the lesson gets the computer game as the big card, and quick match says it needs an account", async () => {
  jest.mocked(shouldOfferTutorial).mockResolvedValue(false);
  const app = await renderRouter(routes);
  const hero = await app.findByTestId("home-ai");
  expect(
    within(hero).getByText(learnOnboarding.game.playComputer),
  ).toBeVisible();
  expect(app.queryByTestId("tutorial-offer")).toBeNull();
  const quick = within(app.getByTestId("home-quickmatch"));
  expect(quick.getByText(quickMatch.accountNeeded)).toBeVisible();
  await fireEvent.press(hero);
  expect(app.getPathname()).toBe("/local/ai");
});

test("a signed-in player keeps quick match as the big card, with a line that says what it is", async () => {
  jest.mocked(shouldOfferTutorial).mockResolvedValue(false);
  setAuthTokenSource({ getToken: async () => "session", clear: jest.fn() });
  const app = await renderRouter(routes);
  const hero = within(await app.findByTestId("home-quickmatch"));
  expect(hero.getByText(quickMatch.alwaysRated)).toBeVisible();
  expect(hero.queryByText(quickMatch.accountNeeded)).toBeNull();
  // The computer game is an ordinary row again.
  expect(
    within(app.getByTestId("home-ai")).getByText(homeCopy.computer),
  ).toBeVisible();
});

test("home offers to continue unfinished games, and not finished or untouched ones", async () => {
  const empty = await renderRouter(routes);
  await empty.findByTestId("home-local");
  expect(empty.queryByText(appGame.home.continueGame)).toBeNull();
  empty.unmount();

  await saveGame(midPlacementFixture);
  await saveComputerGame({ level: "adag", state: midPlacementFixture });
  const app = await renderRouter(routes);
  const computer = within(await app.findByTestId("home-continue-ai"));
  expect(computer.getByText(appGame.home.continueGame)).toBeVisible();
  expect(
    computer.getByText(new RegExp(appGame.computer.levels.adag.name)),
  ).toBeVisible();
  await fireEvent.press(app.getByTestId("home-continue-local"));
  expect(app.getPathname()).toBe("/local");
});
