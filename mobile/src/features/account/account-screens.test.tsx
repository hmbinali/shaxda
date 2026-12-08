import { act, fireEvent, render } from "@testing-library/react-native";
import { Alert, StyleSheet, type AlertButton } from "react-native";
import { Redirect, router } from "expo-router";
import { appAccount } from "@shaxda/i18n/app-account";
import { responseFixtures } from "@shaxda/shared/api";
import { accountRequest, readAccount, type AccountState } from "@/auth/account";
import { AccountError, signOut, subscribeSession } from "@/auth/session";
import { signInWithApple } from "@/auth/providers";
import LoginRoute from "../../../app/login";
import { AccountScreen } from "./AccountScreen";
import DeleteRoute from "../../../app/account/delete";
import { Deletion } from "./Deletion";
import { Register, SettingsForm, AvatarSettings } from "./ProfileForms";
import { accountDate, accountDateTime, copy } from "./controls";
import { messages } from "@shaxda/i18n";
import { theme } from "@/theme";

jest.mock("expo-router", () => ({
  router: { push: jest.fn(), replace: jest.fn() },
  Redirect: jest.fn(() => null),
  useFocusEffect: (callback: () => () => void) =>
    jest.requireActual("react").useEffect(callback, [callback]),
}));
jest.mock("@/auth/providers", () => ({
  signInWithGoogle: jest.fn(),
  signInWithApple: jest.fn(),
}));
jest.mock("@/auth/account", () => ({
  accountRequest: jest.fn(),
  readAccount: jest.fn(),
}));
jest.mock("@/auth/session", () => ({
  ...jest.requireActual("@/auth/session"),
  signOut: jest.fn(),
  subscribeSession: jest.fn(),
}));
const api = jest.mocked(accountRequest);
const alert = jest.spyOn(Alert, "alert");
/** The buttons of the alert that is open, by their text. */
function alertButton(text: string) {
  const buttons = alert.mock.lastCall?.[2] as AlertButton[];
  return buttons.find((button) => button.text === text)!;
}
const incomplete = {
  status: "incomplete",
  email: "player@example.invalid",
  suggestions: ["fixture"],
  registration: { imageUrl: null, avatarColor: "#987654" },
} as const;
const owner: AccountState = {
  ...incomplete,
  suggestions: [...incomplete.suggestions],
};
const complete = responseFixtures.me;
const words = copy.accountDelete;
const { cancel } = messages.so.localGame.tabletop;
const status = { dueAt: null, username: null, now: 1000, recent: true };
beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(subscribeSession).mockReturnValue(() => {});
  alert.mockImplementation(() => {});
});

test("account dates are Somali dates on the phone's clock, with the hour for a deadline", () => {
  const moment = new Date(2026, 11, 8, 14, 5, 11, 456).getTime();
  expect(accountDate(moment)).toBe("8 Diseembar 2026");
  expect(accountDateTime(moment)).toBe("8 Diseembar 2026, 14:05");
});

test("registration lower-cases the name as it is typed and sends it with the selected avatar", async () => {
  const refresh = jest.fn();
  const screen = await render(<Register me={owner} refresh={refresh} />);
  const field = screen.getByLabelText(copy.pages.register.usernameLabel);
  expect(field.props).toMatchObject({
    autoCapitalize: "none",
    autoCorrect: false,
    returnKeyType: "done",
  });
  await fireEvent.changeText(field, " Board_7 ");
  expect(field).toHaveDisplayValue("board_7");
  await fireEvent.press(
    screen.getByRole("radio", { name: copy.pages.register.googleAvatar }),
  );
  await fireEvent.press(
    screen.getByRole("button", { name: copy.pages.register.confirm }),
  );
  expect(api).toHaveBeenCalledWith("register", {
    username: "board_7",
    avatarMode: "google",
  });
  expect(refresh).toHaveBeenCalled();
});
test("registration checks the name against the shared rule as it is typed", async () => {
  const screen = await render(<Register me={owner} refresh={jest.fn()} />);
  const field = screen.getByLabelText(copy.pages.register.usernameLabel);
  const submit = screen.getByRole("button", {
    name: copy.pages.register.confirm,
  });
  const check = () => screen.getByTestId("username-check");
  const color = () => StyleSheet.flatten(check().props.style).color;
  // Nothing to check yet, and nothing to confirm.
  expect(screen.queryByTestId("username-check")).toBeNull();
  expect(submit).toBeDisabled();

  // A name that is only too short gets the rule as a hint, not an error.
  await fireEvent.changeText(field, "a!");
  expect(check()).toHaveTextContent(copy.accountErrors.invalid);
  expect(color()).toBe(theme.colors.textMuted);
  await fireEvent.changeText(field, "a!b");
  expect(check()).toHaveTextContent(copy.accountErrors.invalid);
  expect(color()).toBe(theme.colors.danger);
  expect(submit).toBeDisabled();

  await fireEvent.changeText(field, " ADMIN ");
  expect(field).toHaveDisplayValue("admin");
  expect(check()).toHaveTextContent(copy.accountErrors.reserved);
  // The name filter answers with the same reserved copy (UGC safety §3).
  await fireEvent.changeText(field, "xaar");
  expect(check()).toHaveTextContent(copy.accountErrors.reserved);
  expect(color()).toBe(theme.colors.danger);
  expect(submit).toBeDisabled();
  await fireEvent.press(submit);
  expect(screen.getByTestId("terms-line-link")).toBeTruthy();

  await fireEvent.press(
    screen.getByRole("button", { name: owner.suggestions[0] }),
  );
  expect(check()).toHaveTextContent("✓ " + appAccount.usernameFormatOk);
  expect(color()).toBe(theme.colors.text);
  expect(submit).toBeEnabled();
  // The check is not an alert: it does not interrupt on every key.
  expect(screen.queryByRole("alert")).toBeNull();
  expect(api).not.toHaveBeenCalled();
});
test("registration fits its heading on one line and names the avatar above it", async () => {
  const screen = await render(<Register me={owner} refresh={jest.fn()} />);
  expect(screen.getByRole("header").props).toMatchObject({
    numberOfLines: 1,
    adjustsFontSizeToFit: true,
  });
  const tree = JSON.stringify(screen.toJSON());
  const label = tree.indexOf(copy.pages.register.avatarLabel);
  expect(label).toBeGreaterThan(-1);
  expect(label).toBeLessThan(tree.indexOf("avatar-letter"));
  expect(tree.indexOf("avatar-letter")).toBeLessThan(
    tree.indexOf("avatar-initial"),
  );
  expect(screen.getAllByText(copy.pages.register.avatarLabel)).toHaveLength(1);
});
test.each(["username", "avatar"] as const)(
  "changing the registration %s clears a taken-name notice before retrying",
  async (edit) => {
    const refresh = jest.fn();
    api.mockRejectedValueOnce(new AccountError("taken"));
    const screen = await render(<Register me={owner} refresh={refresh} />);
    const field = screen.getByLabelText(copy.pages.register.usernameLabel);
    await fireEvent.changeText(field, "loox_7");
    const submit = screen.getByRole("button", {
      name: copy.pages.register.confirm,
    });
    await fireEvent.press(submit);
    expect(screen.getByRole("alert")).toHaveTextContent(
      copy.accountErrors.taken,
    );
    if (edit === "username") {
      await fireEvent.changeText(field, "loox_8");
    } else {
      await fireEvent.press(
        screen.getByRole("radio", { name: copy.pages.register.googleAvatar }),
      );
    }
    expect(screen.queryByRole("alert")).toBeNull();
    expect(api).toHaveBeenCalledTimes(1);
    expect(refresh).not.toHaveBeenCalled();
  },
);
test("registration fills the confirm button and keeps delete as a quiet red link below it", async () => {
  const screen = await render(<Register me={owner} refresh={jest.fn()} />);
  const confirm = screen.getByRole("button", {
    name: copy.pages.register.confirm,
  });
  expect(StyleSheet.flatten(confirm.props.style)).toMatchObject({
    backgroundColor: theme.palette.walnut,
    minHeight: theme.sizes.primaryButtonMinHeight,
  });
  const remove = screen.getByRole("link", {
    name: copy.pages.account.deleteLink,
  });
  expect(
    screen.queryByRole("button", { name: copy.pages.account.deleteLink }),
  ).toBeNull();
  expect(StyleSheet.flatten(remove.props.style).borderWidth).toBeUndefined();
  expect(
    StyleSheet.flatten(
      screen.getByText(copy.pages.account.deleteLink).props.style,
    ).color,
  ).toBe(theme.colors.danger);
  // Delete comes last, after confirm and sign out.
  const order = screen
    .getAllByRole(/button|link/)
    .map((control) => control.props.accessibilityLabel);
  expect(order.slice(-3)).toEqual([
    copy.pages.register.confirm,
    copy.pages.account.logout,
    copy.pages.account.deleteLink,
  ]);
  await fireEvent.press(remove);
  expect(router.push).toHaveBeenCalledWith("/account/delete");
});
test.each(["register", "settings"] as const)(
  "the %s page asks before signing out",
  async (page) => {
    api.mockResolvedValue(responseFixtures.progress);
    const screen = await render(
      page === "register" ? (
        <Register me={owner} refresh={jest.fn()} />
      ) : (
        <SettingsForm settings={complete.settings} refresh={jest.fn()} />
      ),
    );
    await fireEvent.press(screen.getByTestId(page + "-logout"));
    expect(alert).toHaveBeenCalledWith(
      appAccount.logoutPrompt,
      undefined,
      expect.any(Array),
    );
    expect(alertButton(cancel).style).toBe("cancel");
    expect(signOut).not.toHaveBeenCalled();
    await act(async () => alertButton(copy.pages.account.logout).onPress?.());
    expect(signOut).toHaveBeenCalledTimes(1);
  },
);
test("rename clears the rejection on edit and skips the request for malformed names", async () => {
  const refresh = jest.fn();
  api
    .mockResolvedValueOnce(responseFixtures.progress)
    .mockRejectedValueOnce(new AccountError("taken"))
    .mockResolvedValueOnce({ username: "loox_8" });
  const screen = await render(
    <SettingsForm
      settings={{ ...complete.settings, nextChangeAt: null }}
      refresh={refresh}
    />,
  );
  const field = screen.getByLabelText(copy.pages.account.usernameLabel);
  const submit = screen.getByRole("button", {
    name: copy.pages.account.saveUsername,
  });
  await fireEvent.changeText(field, "loox_7");
  await fireEvent.press(submit);
  expect(screen.getByRole("alert")).toHaveTextContent(copy.accountErrors.taken);
  await fireEvent.changeText(field, "x");
  expect(screen.queryByRole("alert")).toBeNull();
  // A malformed name cannot be sent; the live check says why.
  expect(submit).toBeDisabled();
  expect(screen.getByTestId("username-check")).toHaveTextContent(
    copy.accountErrors.invalid,
  );
  await fireEvent.press(submit);
  expect(api.mock.calls.filter(([id]) => id === "changeUsername")).toHaveLength(
    1,
  );
  await fireEvent.changeText(field, " LOOX_8 ");
  expect(field).toHaveDisplayValue("loox_8");
  expect(screen.queryByRole("alert")).toBeNull();
  await fireEvent.press(submit);
  expect(api).toHaveBeenLastCalledWith("changeUsername", {
    username: "loox_8",
  });
  expect(refresh).toHaveBeenCalledTimes(1);
});
test("a late rejection for the previous registration name stays dismissed", async () => {
  let reject!: (error: AccountError) => void;
  api.mockReturnValueOnce(
    new Promise((_, rejectRequest) => {
      reject = rejectRequest;
    }),
  );
  const screen = await render(<Register me={owner} refresh={jest.fn()} />);
  const field = screen.getByLabelText(copy.pages.register.usernameLabel);
  const submit = screen.getByRole("button", {
    name: copy.pages.register.confirm,
  });
  await fireEvent.changeText(field, "loox_7");
  await fireEvent.press(submit);
  expect(submit).toBeDisabled();
  await fireEvent.changeText(field, "loox_8");
  await act(async () => reject(new AccountError("taken")));
  expect(screen.queryByRole("alert")).toBeNull();
  expect(submit).toBeEnabled();
});
test("settings preserve the cooldown and open the owner's history and confirmed public profile", async () => {
  const nextChangeAt = Date.now() + 30 * 86400_000;
  api.mockResolvedValue({
    ...responseFixtures.progress,
    dhibco: undefined,
    title: undefined,
    nextAt: undefined,
    level: 1,
  } as Awaited<ReturnType<typeof accountRequest<"progress">>>);
  const screen = await render(
    <SettingsForm
      settings={{ ...complete.settings, nextChangeAt }}
      refresh={jest.fn()}
    />,
  );
  expect(
    screen.getByRole("button", { name: copy.pages.account.saveUsername }),
  ).toBeDisabled();
  expect(
    screen.getByText(new RegExp(accountDateTime(nextChangeAt))),
  ).toBeVisible();
  expect(
    screen.getByText(new RegExp(accountDate(complete.settings.joinedAt))),
  ).toBeVisible();
  expect(screen.queryByText(copy.progression.points.label)).toBeNull();
  // The current name is not checked, and nothing is while renaming is closed.
  expect(screen.queryByTestId("username-check")).toBeNull();
  await fireEvent.changeText(
    screen.getByLabelText(copy.pages.account.usernameLabel),
    "unsaved",
  );
  expect(screen.queryByTestId("username-check")).toBeNull();
  // The profile and history links live on the Adiga tab, not here as well.
  expect(
    screen.queryByRole("button", { name: copy.pages.account.profileLink }),
  ).toBeNull();
  expect(screen.queryByRole("button", { name: copy.nav.history })).toBeNull();
});
test("large text settings cannot push the heading or the avatar letter past 1.3", async () => {
  const screen = await render(
    <AvatarSettings
      settings={{ ...complete.settings, avatarMode: "initial" }}
    />,
  );
  expect(screen.getByRole("header").props.maxFontSizeMultiplier).toBe(1.3);
  const letter = screen.getByTestId("avatar-letter");
  expect(letter).toHaveTextContent(
    complete.settings.username.slice(0, 1).toUpperCase(),
  );
  expect(letter.props.maxFontSizeMultiplier).toBe(1.3);
});
test("changing the avatar submits the mode without identity fields", async () => {
  const screen = await render(<AvatarSettings settings={complete.settings} />);
  expect(screen.getAllByText(copy.pages.register.avatarLabel)).toHaveLength(1);
  await fireEvent.press(
    screen.getByRole("radio", { name: copy.pages.register.initialAvatar }),
  );
  await fireEvent.press(
    screen.getByRole("button", { name: copy.pages.account.saveAvatar }),
  );
  expect(api).toHaveBeenCalledWith("changeAvatar", { avatarMode: "initial" });
});

test.each([owner, complete])(
  "requires matching typed confirmation and a separate acknowledgement",
  async (me) => {
    const onRequested = jest.fn();
    api
      .mockResolvedValueOnce(status)
      .mockResolvedValueOnce(responseFixtures.requestDeletion);
    const screen = await render(
      <Deletion owner={me} refresh={jest.fn()} onRequested={onRequested} />,
    );
    const submit = screen.getByRole("button", { name: words.submit });
    const label =
      me.status === "incomplete" ? words.confirmEmail : words.confirmUsername;
    const value = me.status === "incomplete" ? me.email : me.settings.username;
    expect(screen.getByTestId("deletion-apple-revoke")).toHaveTextContent(
      words.appleRevoke,
    );
    expect(submit).toBeDisabled();
    // Every disclosure stays on the page, word for word.
    for (const effect of words.effects)
      expect(screen.getByText(effect)).toBeVisible();
    // The consent is a checkbox with a drawn box, not a button.
    const consent = screen.getByRole("checkbox", { name: words.acknowledge });
    expect(consent).not.toBeChecked();
    expect(screen.queryByTestId("checkbox-tick")).toBeNull();
    expect(StyleSheet.flatten(consent.props.style).borderWidth).toBeUndefined();
    expect(screen.getByLabelText(label).props).toMatchObject({
      keyboardType: me.status === "incomplete" ? "email-address" : "default",
      returnKeyType: "done",
    });
    await fireEvent.changeText(screen.getByLabelText(label), "wrong");
    await fireEvent.press(consent);
    expect(consent).toBeChecked();
    expect(screen.getByTestId("checkbox-tick")).toBeVisible();
    expect(submit).toBeDisabled();
    await fireEvent.changeText(
      screen.getByLabelText(label),
      " " + value.toUpperCase() + " ",
    );
    expect(submit).toBeEnabled();
    await fireEvent.press(submit);
    expect(api).toHaveBeenLastCalledWith("requestDeletion", {
      confirm: " " + value.toUpperCase() + " ",
      acknowledge: "on",
    });
    expect(onRequested).toHaveBeenCalledWith(
      responseFixtures.requestDeletion.dueAt,
    );
    expect(signOut).toHaveBeenCalled();
  },
);
test("requires a new provider sign-in for a stale session", async () => {
  api.mockResolvedValueOnce({ ...status, recent: false });
  const screen = await render(
    <Deletion owner={owner} refresh={jest.fn()} onRequested={jest.fn()} />,
  );
  expect(screen.queryByRole("button", { name: words.submit })).toBeNull();
  expect(
    screen.getByRole("button", { name: copy.pages.login.google }),
  ).toBeVisible();
});
test("the deletion receipt gives the exact deadline and a return to sign-in", async () => {
  jest.mocked(readAccount).mockResolvedValue(complete);
  jest.mocked(subscribeSession).mockImplementationOnce((notify) => {
    jest.mocked(signOut).mockImplementationOnce(async () => {
      jest.mocked(readAccount).mockResolvedValue({ status: "signedOut" });
      notify();
    });
    return () => {};
  });
  api
    .mockResolvedValueOnce(status)
    .mockResolvedValueOnce(responseFixtures.requestDeletion);
  const screen = await render(<DeleteRoute />);
  await fireEvent.changeText(
    screen.getByTestId("deletion-confirm"),
    complete.settings.username,
  );
  await fireEvent.press(screen.getByTestId("deletion-acknowledge"));
  await fireEvent.press(screen.getByTestId("deletion-submit"));
  expect(signOut).toHaveBeenCalledTimes(1);
  expect(readAccount).toHaveBeenCalledTimes(2);
  expect(screen.getByTestId("deletion-receipt-deadline")).toHaveTextContent(
    words.pendingBody +
      " · " +
      accountDateTime(responseFixtures.requestDeletion.dueAt),
  );
  expect(screen.getByTestId("deletion-apple-revoke")).toHaveTextContent(
    words.appleRevoke,
  );
  await fireEvent.press(screen.getByTestId("deletion-sign-in-again"));
  expect(router.replace).toHaveBeenCalledWith("/login");
});
test.each(["reauth", "differentAccount"] as const)(
  "returns to provider reauthentication when submission gets %s",
  async (code) => {
    api
      .mockResolvedValueOnce(status)
      .mockRejectedValueOnce(new AccountError(code));
    const onRequested = jest.fn();
    const screen = await render(
      <Deletion owner={owner} refresh={jest.fn()} onRequested={onRequested} />,
    );
    await fireEvent.changeText(
      screen.getByLabelText(words.confirmEmail),
      owner.email,
    );
    await fireEvent.press(screen.getByRole("checkbox"));
    await fireEvent.press(screen.getByRole("button", { name: words.submit }));
    expect(screen.queryByRole("button", { name: words.submit })).toBeNull();
    expect(screen.getByText(words.errors[code])).toBeVisible();
    await fireEvent.press(screen.getByRole("button", { name: /Apple/ }));
    expect(signInWithApple).toHaveBeenCalledWith(true);
    expect(onRequested).not.toHaveBeenCalled();
    expect(signOut).not.toHaveBeenCalled();
  },
);
test("shows the server's late-cancel result if the deadline passes with the screen open", async () => {
  api
    .mockResolvedValueOnce({ ...status, now: 999, dueAt: 1000 })
    .mockRejectedValueOnce(new AccountError("tooLateToCancel"));
  const refresh = jest.fn();
  const screen = await render(
    <Deletion
      owner={{ status: "pendingDeletion", dueAt: 1000 }}
      refresh={refresh}
      onRequested={jest.fn()}
    />,
  );
  expect(screen.getByTestId("deletion-apple-revoke")).toHaveTextContent(
    words.appleRevoke,
  );
  await fireEvent.press(screen.getByRole("button", { name: words.cancel }));
  expect(screen.getByText(words.errors.tooLateToCancel)).toBeVisible();
  expect(screen.queryByRole("button", { name: words.cancel })).toBeNull();
  expect(refresh).not.toHaveBeenCalled();
});
test.each([999, 1000])(
  "checks pending cancellation against server time %i",
  async (now) => {
    const refresh = jest.fn();
    api.mockResolvedValueOnce({
      dueAt: 1000,
      now,
      recent: true,
      username: null,
    });
    const screen = await render(
      <Deletion
        owner={{ status: "pendingDeletion", dueAt: 1000 }}
        refresh={refresh}
        onRequested={jest.fn()}
      />,
    );
    expect(screen.getByText(new RegExp(accountDateTime(1000)))).toBeVisible();
    if (now === 1000) {
      expect(screen.queryByRole("button", { name: words.cancel })).toBeNull();
      expect(screen.getByText(words.finalizing)).toBeVisible();
    } else {
      await fireEvent.press(screen.getByRole("button", { name: words.cancel }));
      expect(api).toHaveBeenLastCalledWith("cancelDeletion");
      expect(refresh).toHaveBeenCalled();
    }
  },
);

test("signing out of the account view inside a tab hands back to the tab", async () => {
  jest.mocked(readAccount).mockResolvedValue(complete);
  api.mockResolvedValue(responseFixtures.progress);
  let changed!: () => void;
  jest.mocked(subscribeSession).mockImplementationOnce((notify) => {
    changed = notify;
    return () => {};
  });
  const onSignedOut = jest.fn();
  const screen = await render(
    <AccountScreen route="account" onSignedOut={onSignedOut} />,
  );
  expect(screen.getByDisplayValue(complete.settings.username)).toBeVisible();
  expect(onSignedOut).not.toHaveBeenCalled();
  jest.mocked(readAccount).mockResolvedValue({ status: "signedOut" });
  await act(async () => changed());
  // The tab closes the view. A redirect would put the sign-in screen in
  // place of the tabs, with no way back.
  expect(onSignedOut).toHaveBeenCalledTimes(1);
  expect(Redirect).not.toHaveBeenCalled();
  expect(screen.queryByText(copy.pages.login.google)).toBeNull();
});
test("the account route on its own still sends a signed-out visitor to sign-in", async () => {
  jest.mocked(readAccount).mockResolvedValue({ status: "signedOut" });
  await render(<AccountScreen route="account" />);
  expect(jest.mocked(Redirect).mock.calls[0]?.[0]).toMatchObject({
    href: "/login",
  });
});
test("sign-in says what an account gives and offers guest play as a text link", async () => {
  jest.mocked(readAccount).mockResolvedValue({ status: "signedOut" });
  const screen = await render(<LoginRoute />);
  expect(screen.getByRole("header")).toHaveTextContent(copy.pages.login.title);
  expect(screen.getByTestId("login-benefits")).toHaveTextContent(
    appAccount.loginBenefits,
  );
  expect(
    screen.getAllByRole("button").map((b) => b.props.accessibilityLabel),
  ).toEqual([copy.pages.login.google, copy.pages.login.apple]);
  await fireEvent.press(
    screen.getByRole("link", {
      name: messages.so.onlineGame.identity.continueAsGuest,
    }),
  );
  expect(router.replace).toHaveBeenCalledWith("/");
});
test.each([
  [owner, "/register"],
  [complete, "/account"],
  [{ status: "pendingDeletion", dueAt: 1000 } as const, "/account/delete"],
] as const)(
  "opens the correct destination after restoring an owner",
  async (me, href) => {
    jest.mocked(readAccount).mockResolvedValue(me);
    await render(<LoginRoute />);
    expect(jest.mocked(Redirect).mock.calls[0]?.[0]).toMatchObject({ href });
  },
);
