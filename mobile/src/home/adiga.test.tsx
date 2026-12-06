import { responseFixtures } from "@shaxda/shared/api";
import { siteContent } from "@shaxda/i18n";
import { act, fireEvent, renderRouter } from "expo-router/testing-library";
import { Text } from "react-native";
import { readAccount } from "@/auth/account";
import { subscribeSession } from "@/auth/session";
import { setHapticsEnabled, setSoundEnabled } from "@/feel";
import AdigaScreen from "./AdigaScreen";

jest.mock("@/auth/account", () => ({ readAccount: jest.fn() }));
jest.mock("@/auth/session", () => ({
  subscribeSession: jest.fn(() => () => {}),
}));
jest.mock("@/features/account/AccountScreen", () => ({
  AccountScreen: () => {
    const { Text } = jest.requireActual("react-native");
    return <Text>settings form</Text>;
  },
}));
jest.mock("@/feel", () => ({
  useFeelPreferences: () => ({ sound: true, haptics: false }),
  setHapticsEnabled: jest.fn(),
  setSoundEnabled: jest.fn(),
}));
const target = () => <Text>destination</Text>;
const routes = {
  account: AdigaScreen,
  login: target,
  history: target,
  "u/[username]": target,
  "learn/hage": target,
  register: target,
  "account/delete": target,
};
test("guests can set each preference independently and enter sign-in", async () => {
  jest.mocked(readAccount).mockResolvedValue({ status: "signedOut" });
  const app = await renderRouter(routes, { initialUrl: "/account" });
  const { sound, vibration } = siteContent.so.progression.menu;
  expect(app.queryByTestId("account-history")).toBeNull();
  await fireEvent(
    app.getByRole("switch", { name: sound }),
    "valueChange",
    false,
  );
  await fireEvent(
    app.getByRole("switch", { name: vibration }),
    "valueChange",
    true,
  );
  expect(setSoundEnabled).toHaveBeenCalledWith(false);
  expect(setHapticsEnabled).toHaveBeenCalledWith(true);
  await fireEvent.press(await app.findByTestId("account-login"));
  expect(app.getPathname()).toBe("/login");
});
test.each([
  ["profile", "/u/" + responseFixtures.me.settings.username],
  ["history", "/history"],
  ["tutorial", "/learn/hage"],
  ["settings", "/account"],
])("opens %s from Adiga", async (id, url) => {
  jest.mocked(readAccount).mockResolvedValue(responseFixtures.me);
  const app = await renderRouter(routes, { initialUrl: "/account" });
  await fireEvent.press(await app.findByTestId("account-" + id));
  expect(app.getPathname()).toBe(url);
  if (id === "settings")
    expect(await app.findByText("settings form")).toBeVisible();
});
test("a session change rereads the account entries", async () => {
  let changed!: () => void;
  const unsubscribe = jest.fn();
  jest.mocked(subscribeSession).mockImplementation((listener) => {
    changed = listener;
    return unsubscribe;
  });
  jest.mocked(readAccount).mockResolvedValue(responseFixtures.me);
  const app = await renderRouter(routes, { initialUrl: "/account" });
  expect(await app.findByTestId("account-history")).toBeVisible();
  jest.mocked(readAccount).mockResolvedValue({ status: "signedOut" });
  await act(async () => changed());
  expect(await app.findByTestId("account-login")).toBeVisible();
  expect(app.queryByTestId("account-history")).toBeNull();
  await app.unmount();
  expect(unsubscribe).toHaveBeenCalled();
});
