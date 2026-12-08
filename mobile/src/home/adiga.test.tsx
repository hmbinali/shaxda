import { responseFixtures } from "@shaxda/shared/api";
import { appLegalCopy, siteContent } from "@shaxda/i18n";
import * as Browser from "expo-web-browser";
import { CONTACT_EMAIL, moderation } from "@shaxda/i18n/moderation";
import { act, fireEvent, renderRouter } from "expo-router/testing-library";
import { Linking, Text } from "react-native";
import * as Sharing from "expo-sharing";
import { readAccount } from "@/auth/account";
import { subscribeSession } from "@/auth/session";
import { setHapticsEnabled, setSoundEnabled } from "@/feel";
import { renderProfileSharePng } from "@/features/share/ProfileShareCard";
import { write } from "@/features/share/testing/shareFile";
import { siteOrigin } from "@/net/origins";
import { requestApi } from "@/net/web";
import AdigaScreen from "./AdigaScreen";

jest.mock("@/auth/account", () => ({ readAccount: jest.fn() }));
jest.mock("@/net/web", () => ({ requestApi: jest.fn() }));
jest.mock("@/features/share/ProfileShareCard", () => ({
  renderProfileSharePng: jest.fn(),
}));
jest.mock("expo-file-system", () =>
  jest.requireActual("@/features/share/testing/shareFile"),
);
jest.mock("expo-sharing", () => ({
  isAvailableAsync: jest.fn(),
  shareAsync: jest.fn(),
}));
jest.mock("expo-web-browser", () => ({ openBrowserAsync: jest.fn() }));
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
const shareName = siteContent.so.pages.account.shareProfile;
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
  expect(await app.findByTestId("account-login")).toBeVisible();
  expect(app.queryByTestId("account-history")).toBeNull();
  expect(app.queryByRole("button", { name: shareName })).toBeNull();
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
  // Android would otherwise draw its teal theme accent on the knob.
  for (const name of [sound, vibration])
    expect(app.getByRole("switch", { name }).props.thumbTintColor).toBe(
      "#FFFFFF",
    );
  await fireEvent.press(await app.findByTestId("account-login"));
  expect(app.getPathname()).toBe("/login");
});
test("an incomplete account can register but cannot share a profile", async () => {
  const { email, imageUrl, avatarColor } = responseFixtures.me.settings;
  jest.mocked(readAccount).mockResolvedValue({
    status: "incomplete",
    registration: { imageUrl, avatarColor },
    suggestions: [],
    email,
  });
  const app = await renderRouter(routes, { initialUrl: "/account" });
  expect(await app.findByTestId("account-register")).toBeVisible();
  expect(app.queryByRole("button", { name: shareName })).toBeNull();
});
test("a pending deletion account cannot share a profile", async () => {
  jest.mocked(readAccount).mockResolvedValue({
    status: "pendingDeletion",
    dueAt: responseFixtures.requestDeletion.dueAt,
  });
  const app = await renderRouter(routes, { initialUrl: "/account" });
  expect(await app.findByTestId("account-deletion")).toBeVisible();
  expect(app.queryByRole("button", { name: shareName })).toBeNull();
});
test("a complete account shares its public profile PNG on tap and can retry when sharing is unavailable", async () => {
  jest.mocked(readAccount).mockResolvedValue(responseFixtures.me);
  jest.mocked(requestApi).mockResolvedValue(responseFixtures.profile);
  jest
    .mocked(Sharing.isAvailableAsync)
    .mockResolvedValueOnce(false)
    .mockResolvedValue(true);
  jest.mocked(renderProfileSharePng).mockResolvedValue("cHJvZmlsZQ==");
  const app = await renderRouter(routes, { initialUrl: "/account" });
  const button = await app.findByRole("button", { name: shareName });
  await fireEvent.press(button);
  expect(app.getByRole("alert")).toHaveTextContent(
    siteContent.so.progression.share.failed,
  );
  expect(requestApi).not.toHaveBeenCalledWith("profile", expect.anything());
  expect(write).not.toHaveBeenCalled();
  expect(Sharing.shareAsync).not.toHaveBeenCalled();
  await fireEvent.press(button);
  expect(requestApi).toHaveBeenCalledWith("profile", {
    params: { username: responseFixtures.me.settings.username },
  });
  expect(renderProfileSharePng).toHaveBeenCalledWith(responseFixtures.profile);
  expect(write).toHaveBeenCalledWith("cHJvZmlsZQ==", { encoding: "base64" });
  expect(Sharing.shareAsync).toHaveBeenCalledTimes(1);
  expect(app.queryByRole("alert")).toBeNull();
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

test.each([
  ["signed out", { status: "signedOut" }],
  ["signed in", responseFixtures.me],
] as const)(
  "%s players can open the privacy policy and terms in the browser",
  async (_, account) => {
    jest.mocked(readAccount).mockResolvedValue(account as never);
    const app = await renderRouter(routes, { initialUrl: "/account" });
    const legal = siteOrigin() + "/legal";
    for (const [name, url] of [
      [appLegalCopy.privacy, legal],
      [appLegalCopy.terms, legal + "#shuruudaha"],
    ]) {
      const row = await app.findByRole("link", { name });
      expect(row.props.accessibilityHint).toBe(appLegalCopy.opensInBrowser);
      await fireEvent.press(row);
      expect(Browser.openBrowserAsync).toHaveBeenLastCalledWith(url);
    }
    // UGC safety §6.4: the published contact opens an email draft.
    const openURL = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
    await fireEvent.press(
      await app.findByRole("link", { name: moderation.contact }),
    );
    expect(openURL).toHaveBeenCalledWith("mailto:" + CONTACT_EMAIL);
    openURL.mockRestore();
    expect(app.getPathname()).toBe("/account");
  },
);
