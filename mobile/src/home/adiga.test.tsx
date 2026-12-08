import { BASE_EQUIPPED } from "@shaxda/shared";
import { responseFixtures } from "@shaxda/shared/api";
import { appLegalCopy, siteContent } from "@shaxda/i18n";
import { appRecords } from "@shaxda/i18n/app-records";
import * as Browser from "expo-web-browser";
import { CONTACT_EMAIL, moderation } from "@shaxda/i18n/moderation";
import {
  act,
  fireEvent,
  renderRouter,
  within,
} from "expo-router/testing-library";
import { Linking, Text } from "react-native";
import * as Sharing from "expo-sharing";
import { readAccount } from "@/auth/account";
import { subscribeSession } from "@/auth/session";
import type { useCollection } from "@/features/collection/equippedSkin";
import { haptic, playSound, setHapticsEnabled, setSoundEnabled } from "@/feel";
import { preloadSounds } from "@/feel/sound";
import { renderProfileSharePng } from "@/features/share/ProfileShareCard";
import { write } from "@/features/share/testing/shareFile";
import { siteOrigin } from "@/net/origins";
import { requestApi } from "@/net/web";
import AdigaScreen from "./AdigaScreen";
import { homeCopy } from "./copy";

jest.mock("@/auth/account", () => ({ readAccount: jest.fn() }));
// The block list is the real store; it tells a refusal from a failure by class.
jest.mock("@/net/web", () => ({
  requestApi: jest.fn(),
  ApiError: class extends Error {},
}));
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
  AccountScreen: ({ onSignedOut }: { onSignedOut?: () => void }) => {
    const { Text } = jest.requireActual("react-native");
    return <Text onPress={onSignedOut}>settings form</Text>;
  },
}));
jest.mock("@/feel", () => ({
  useFeelPreferences: () => ({ sound: true, haptics: false }),
  setHapticsEnabled: jest.fn(),
  setSoundEnabled: jest.fn(),
  haptic: jest.fn(),
  playSound: jest.fn(),
}));
jest.mock("@/feel/sound", () => ({ preloadSounds: jest.fn(async () => {}) }));
// The store that the boards and stones row and the profile card both read.
type Collection = ReturnType<typeof useCollection>;
const guestCollection: Collection = {
  access: "guest",
  equipped: BASE_EQUIPPED,
  progress: null,
  busy: false,
  notice: null,
};
let mockCollection = guestCollection;
jest.mock("@/features/collection/equippedSkin", () => ({
  useCollection: () => mockCollection,
}));
// The boards and stones row draws a small board; its picture is not under test.
jest.mock("@/board", () => ({
  ...jest.requireActual("@/board"),
  Board: () => null,
}));
jest.mock("expo-constants", () => {
  const actual = jest.requireActual("expo-constants");
  return {
    __esModule: true,
    ...actual,
    default: {
      ...actual.default,
      expoConfig: { name: "Shaxda", version: "1.2.3" },
    },
  };
});
beforeEach(() => {
  jest.clearAllMocks();
  mockCollection = guestCollection;
});
const target = () => <Text>destination</Text>;
const so = siteContent.so;
const copy = appRecords.adiga;
const shareName = so.pages.account.shareProfile;
// Every text on the page in reading order, the hidden chevrons included.
const pageOrder = (app: { toJSON: () => unknown }, texts: string[]) => {
  const page = JSON.stringify(app.toJSON());
  return texts.map((text) => page.indexOf(JSON.stringify(text).slice(1, -1)));
};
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
  // Switching haptics on answers with one tick; switching sound off is silent.
  expect(jest.mocked(haptic).mock.calls).toEqual([["place"]]);
  expect(preloadSounds).not.toHaveBeenCalled();
  expect(playSound).not.toHaveBeenCalled();
  // Android would otherwise draw its teal theme accent on the knob.
  for (const name of [sound, vibration])
    expect(app.getByRole("switch", { name }).props.thumbTintColor).toBe(
      "#FFFFFF",
    );
  await fireEvent.press(await app.findByTestId("account-login"));
  expect(app.getPathname()).toBe("/login");
});
test("switching sound on plays one sample after the sounds are warm; switching haptics off does nothing", async () => {
  jest.mocked(readAccount).mockResolvedValue({ status: "signedOut" });
  const app = await renderRouter(routes, { initialUrl: "/account" });
  const { sound, vibration } = siteContent.so.progression.menu;
  let warm!: () => void;
  jest.mocked(preloadSounds).mockReturnValueOnce(
    new Promise<void>((resolve) => {
      warm = resolve;
    }),
  );
  await fireEvent(
    app.getByRole("switch", { name: sound }),
    "valueChange",
    true,
  );
  expect(setSoundEnabled).toHaveBeenCalledWith(true);
  // A cue that is not decoded yet would be dropped, so the sample waits.
  expect(playSound).not.toHaveBeenCalled();
  await act(async () => warm());
  expect(jest.mocked(playSound).mock.calls).toEqual([["place"]]);
  expect(jest.mocked(setSoundEnabled).mock.invocationCallOrder[0]).toBeLessThan(
    jest.mocked(playSound).mock.invocationCallOrder[0],
  );
  await fireEvent(
    app.getByRole("switch", { name: vibration }),
    "valueChange",
    false,
  );
  expect(setHapticsEnabled).toHaveBeenCalledWith(false);
  expect(haptic).not.toHaveBeenCalled();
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
test("a sign-out in the settings view returns to the Adiga list as a guest", async () => {
  jest.mocked(readAccount).mockResolvedValue(responseFixtures.me);
  const app = await renderRouter(routes, { initialUrl: "/account" });
  await fireEvent.press(await app.findByTestId("account-settings"));
  // The account page reports the sign-out; the tab stays in place.
  jest.mocked(readAccount).mockResolvedValue({ status: "signedOut" });
  await fireEvent.press(await app.findByText("settings form"));
  expect(app.getPathname()).toBe("/account");
  expect(app.queryByText("settings form")).toBeNull();
  expect(await app.findByTestId("account-login")).toBeVisible();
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

test("a signed-in player sees a profile card, then grouped rows that show where they lead", async () => {
  const { username } = responseFixtures.me.settings;
  const { title, level, dhibco, nextAt } = responseFixtures.progress;
  mockCollection = {
    ...guestCollection,
    access: "owner",
    progress: { title, level, dhibco, nextAt },
  };
  jest.mocked(readAccount).mockResolvedValue(responseFixtures.me);
  const app = await renderRouter(routes, { initialUrl: "/account" });
  const card = within(await app.findByTestId("account-profile-card"));
  expect(card.getByText("@" + username)).toBeVisible();
  // At large text sizes the avatar letter stays inside its circle.
  expect(
    card.getByText(responseFixtures.me.settings.initial, {
      includeHiddenElements: true,
    }).props.maxFontSizeMultiplier,
  ).toBe(1.3);
  expect(
    card.getByText(
      so.progression.title[title] +
        " · " +
        so.progression.level.label.replace("{n}", String(level)),
    ),
  ).toBeVisible();
  expect(app.getAllByRole("header").map((h) => h.props.children)).toEqual([
    so.progression.tabs.me,
    copy.sections.games,
    copy.sections.settings,
    copy.sections.help,
  ]);
  const order = pageOrder(app, [
    "@" + username,
    copy.sections.games,
    so.pages.account.profileLink,
    so.nav.history,
    so.progression.picker.title,
    shareName,
    copy.sections.settings,
    so.pages.account.title,
    so.progression.menu.sound,
    so.progression.menu.vibration,
    copy.sections.help,
    homeCopy.replayTutorial,
    appLegalCopy.privacy,
    appLegalCopy.terms,
    moderation.contact,
    "Shaxda 1.2.3",
  ]);
  expect(order[0]).toBeGreaterThan(0);
  expect(order).toEqual([...order].sort((a, b) => a - b));
  // A chevron marks each row that leaves the page; sharing stays on it.
  const chevron = (row: Parameters<typeof within>[0]) =>
    within(row).queryByText("›", { includeHiddenElements: true });
  for (const id of [
    "profile",
    "history",
    "settings",
    "tutorial",
    "privacy",
    "terms",
    "contact",
  ])
    expect(chevron(app.getByTestId("account-" + id))).not.toBeNull();
  expect(
    chevron(
      app.getByRole("link", { name: new RegExp(so.progression.picker.title) }),
    ),
  ).not.toBeNull();
  expect(chevron(app.getByRole("button", { name: shareName }))).toBeNull();
});

test("the profile card shows only the name until the level is known", async () => {
  jest.mocked(readAccount).mockResolvedValue(responseFixtures.me);
  const app = await renderRouter(routes, { initialUrl: "/account" });
  const card = within(await app.findByTestId("account-profile-card"));
  expect(
    card.getByText("@" + responseFixtures.me.settings.username),
  ).toBeVisible();
  expect(card.queryByText(/·/)).toBeNull();
});

test("a guest sees sign-in first, then settings, help and the app version", async () => {
  jest.mocked(readAccount).mockResolvedValue({ status: "signedOut" });
  const app = await renderRouter(routes, { initialUrl: "/account" });
  const login = await app.findByTestId("account-login");
  expect(
    within(login).getByText("›", { includeHiddenElements: true }),
  ).toBeTruthy();
  expect(app.queryByTestId("account-profile-card")).toBeNull();
  expect(app.queryByTestId("account-settings")).toBeNull();
  expect(app.getAllByRole("header").map((h) => h.props.children)).toEqual([
    so.progression.tabs.me,
    copy.sections.settings,
    copy.sections.help,
  ]);
  expect(app.getByTestId("app-version")).toHaveTextContent("Shaxda 1.2.3");
  // The block list belongs to an account, so a guest never asks for it.
  expect(app.queryByTestId("account-blocked")).toBeNull();
  expect(requestApi).not.toHaveBeenCalledWith("blockedPlayers");
});

// Last in the file: the block list it loads stays in the store afterwards.
test("a member opens the blocked players under settings and unblocks them in place", async () => {
  const blocked = ["zahra", "xamdi"];
  let refuse = false;
  jest.mocked(requestApi).mockImplementation((async (
    id: string,
    input?: { params: { username: string }; body: { blocked: boolean } },
  ) => {
    if (id === "blockedPlayers")
      return { blocked: blocked.map((username) => ({ username })) };
    if (id !== "setBlock" || refuse) throw new Error("refused");
    return { username: input!.params.username, blocked: input!.body.blocked };
  }) as never);
  jest.mocked(readAccount).mockResolvedValue(responseFixtures.me);
  const app = await renderRouter(routes, { initialUrl: "/account" });
  const row = await app.findByTestId("account-blocked");
  const count = (n: number) => within(row).getByText(String(n));
  expect(count(2)).toBeVisible();
  expect(row).toBeCollapsed();
  expect(app.queryByTestId("account-blocked-list")).toBeNull();
  // The row sits with the settings, above help.
  const order = pageOrder(app, [
    so.progression.menu.vibration,
    copy.blocked.title,
    copy.sections.help,
  ]);
  expect(order).toEqual([...order].sort((a, b) => a - b));

  await fireEvent.press(row);
  expect(row).toBeExpanded();
  const list = within(app.getByTestId("account-blocked-list"));
  const names = () => list.queryAllByText(/^@/).map((n) => n.props.children);
  const unblock = (name: string) =>
    list.getByRole("button", { name: moderation.unblock + ": @" + name });
  expect(names()).toEqual(["@xamdi", "@zahra"]);

  await fireEvent.press(unblock("xamdi"));
  expect(requestApi).toHaveBeenLastCalledWith("setBlock", {
    params: { username: "xamdi" },
    body: { blocked: false },
  });
  expect(names()).toEqual(["@zahra"]);
  expect(count(1)).toBeVisible();

  // A failed unblock says so and keeps the name.
  refuse = true;
  await fireEvent.press(unblock("zahra"));
  expect(list.getByRole("alert")).toHaveTextContent(
    so.accountDelete.errors.requestFailed,
  );
  expect(names()).toEqual(["@zahra"]);
  refuse = false;
  await fireEvent.press(unblock("zahra"));
  expect(list.queryByRole("alert")).toBeNull();
  expect(list.getByText(copy.blocked.empty)).toBeVisible();
  expect(count(0)).toBeVisible();
  expect(app.getPathname()).toBe("/account");
});
