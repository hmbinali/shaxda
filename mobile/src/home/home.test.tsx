import { fireEvent, renderRouter } from "expo-router/testing-library";
import { Text } from "react-native";
import { messages, siteContent } from "@shaxda/i18n";
import HomeScreen from "./HomeScreen";
import {
  shouldOfferTutorial,
  dismissTutorialOffer,
} from "@/features/learn/progress";

jest.mock("@/features/learn/progress", () => ({
  shouldOfferTutorial: jest.fn(async () => true),
  dismissTutorialOffer: jest.fn(async () => {}),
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
    expect(await app.findByText(messages.so.pwa.install.dismiss)).toBeVisible();
    expect(shouldOfferTutorial).toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
    await fireEvent.press(app.getByText(siteContent.so.nav.learn));
    expect(dismissTutorialOffer).toHaveBeenCalled();
    expect(app.getPathname()).toBe("/learn/hage");
  } finally {
    fetch.mockRestore();
  }
});
