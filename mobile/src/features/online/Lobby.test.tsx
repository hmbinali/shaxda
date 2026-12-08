import { runInNewContext } from "node:vm";
import {
  act,
  fireEvent,
  render,
  waitFor,
  within,
} from "@testing-library/react-native";
import { Share, StyleSheet } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Clipboard from "expo-clipboard";
import { InviteActions } from "./InviteActions";
import { setAuthTokenSource } from "@/net/session";
import { messages, siteContent } from "@shaxda/i18n";
import { appLobby } from "@shaxda/i18n/app-lobby";
import { quickMatch } from "@shaxda/i18n/quick-match";
import { Lobby } from "./Lobby";
import { turnstileSiteKey } from "@/net/origins";
import { theme } from "@/theme";

const mockPush = jest.fn();
jest.mock("expo-router", () => ({
  useRouter: () => ({ push: mockPush }),
  useFocusEffect: (onFocus: () => void) =>
    jest.requireActual("react").useEffect(onFocus, [onFocus]),
}));
jest.mock("react-native-webview", () => ({
  WebView: jest.requireActual("react-native").View,
}));
jest.mock("@/net/invite", () => ({
  ...jest.requireActual("@/net/invite"),
  guestId: jest.fn(async () => "device-id"),
}));
jest.mock("@/net/origins", () => ({
  ...jest.requireActual("@/net/origins"),
  turnstileSiteKey: jest.fn(),
}));
jest.mock("expo-clipboard", () => ({
  setStringAsync: jest.fn(async () => true),
}));
jest.mock("@react-native-async-storage/async-storage", () => ({
  __esModule: true,
  default: jest.requireActual(
    "@react-native-async-storage/async-storage/jest/async-storage-mock",
  ),
}));
const copy = messages.so.onlineGame;
const roomCode = "ABCDEFGH";
const complete = {
  status: "complete",
  account: {
    username: "ciyaar_a",
    avatar: { mode: "initial", imageUrl: null, color: "#654321", initial: "C" },
  },
};
const originalFetch = globalThis.fetch;
const wire = jest.fn<Promise<unknown>, [string, RequestInit]>(async () => ({
  ok: true,
  json: async () => ({ v: 1, type: "roomCreated", roomCode: "ABCDEFGH" }),
}));
beforeEach(async () => {
  globalThis.fetch = wire as unknown as typeof fetch;
  await AsyncStorage.clear();
});
afterEach(() => {
  setAuthTokenSource(null);
  globalThis.fetch = originalFetch;
  jest.clearAllMocks();
});

test("guest creation passes a single widget token, expanding the same WebView for interaction", async () => {
  jest.mocked(turnstileSiteKey).mockReturnValue("test-key");
  const onJoin = jest.fn();
  const view = await render(<Lobby onJoin={onJoin} />);
  await fireEvent.changeText(
    await view.findByLabelText(copy.nameLabel),
    "Marti",
  );
  expect(view.queryByTestId("turnstile")).toBeNull();
  await fireEvent.press(view.getByText(copy.createRoom));
  const widget = view.getByTestId("turnstile", { includeHiddenElements: true });
  expect(widget.props.source.baseUrl).toBe("http://localhost:5173");
  expect(widget.props.style).toMatchObject({ width: 0, height: 0 });
  // Execute the inline bootstrap with a local widget and native bridge.
  const renderWidget = jest.fn();
  const postMessage = jest.fn();
  const script = /<script>([\s\S]*?)<\/script>/.exec(
    widget.props.source.html,
  )?.[1];
  expect(script).toBeDefined();
  runInNewContext(script + "\nloaded()", {
    turnstile: { render: renderWidget },
    window: { ReactNativeWebView: { postMessage } },
  });
  const config = renderWidget.mock.calls[0][1];
  expect(config).toMatchObject({
    sitekey: "test-key",
    appearance: "interaction-only",
  });
  config["before-interactive-callback"]();
  await fireEvent(widget, "message", {
    nativeEvent: { data: postMessage.mock.lastCall![0] },
  });
  expect(view.getByText(messages.so.localGame.tabletop.cancel)).toBeTruthy();
  config.callback("mock-token");
  await fireEvent(widget, "message", {
    nativeEvent: { data: postMessage.mock.lastCall![0] },
  });
  await waitFor(() => expect(onJoin).toHaveBeenCalledTimes(1));
  expect(wire).toHaveBeenCalledWith(
    "http://localhost:8787/rooms",
    expect.objectContaining({
      body: JSON.stringify({ turnstileToken: "mock-token" }),
    }),
  );
});

test("a valid invite joins by code without running Turnstile; a bad widget message never creates a room", async () => {
  jest.mocked(turnstileSiteKey).mockReturnValue("key");
  const onJoin = jest.fn();
  const view = await render(<Lobby code="ABCDEFGH" onJoin={onJoin} />);
  await fireEvent.changeText(
    await view.findByLabelText(copy.nameLabel),
    "Marti",
  );
  await fireEvent.press(view.getByText(copy.joinRoom));
  expect(onJoin.mock.calls[0][0].roomCode).toBe("ABCDEFGH");
  expect(view.queryByTestId("turnstile")).toBeNull();
  await fireEvent.press(view.getByText(copy.createRoom));
  await fireEvent(
    view.getByTestId("turnstile", { includeHiddenElements: true }),
    "message",
    { nativeEvent: { data: "bad" } },
  );
  // A failed attempt is reported under the button that made it.
  expect(view.getByTestId("online-error-create")).toHaveTextContent(
    copy.errors.turnstileFailed,
  );
  expect(wire).not.toHaveBeenCalled();
});

test("the local bypass proceeds straight to the existing create request", async () => {
  jest.mocked(turnstileSiteKey).mockReturnValue("");
  const view = await render(<Lobby onJoin={jest.fn()} />);
  await fireEvent.changeText(
    await view.findByTestId("online-guest-name"),
    "Marti",
  );
  await fireEvent.press(view.getByText(copy.createRoom));
  expect(view.queryByTestId("turnstile")).toBeNull();
  expect(wire).toHaveBeenCalledWith(
    "http://localhost:8787/rooms",
    expect.objectContaining({ body: "{}" }),
  );
});

test("a release build without a site key refuses to create a room", async () => {
  jest.mocked(turnstileSiteKey).mockReturnValue("");
  const scope = globalThis as typeof globalThis & { __DEV__: boolean };
  const dev = scope.__DEV__;
  scope.__DEV__ = false;
  try {
    const onJoin = jest.fn();
    const view = await render(<Lobby onJoin={onJoin} />);
    await fireEvent.changeText(
      await view.findByTestId("online-guest-name"),
      "Marti",
    );
    await fireEvent.press(view.getByText(copy.createRoom));
    expect(view.getByTestId("online-error-create")).toHaveTextContent(
      copy.errors.createFailed,
    );
    expect(view.queryByTestId("turnstile")).toBeNull();
    expect(wire).not.toHaveBeenCalled();
    expect(onJoin).not.toHaveBeenCalled();
  } finally {
    scope.__DEV__ = dev;
  }
});

test("placeholders use the muted text token, not the faint system grey", async () => {
  jest.mocked(turnstileSiteKey).mockReturnValue("");
  const view = await render(<Lobby onJoin={jest.fn()} />);
  const name = await view.findByTestId("online-guest-name");
  const code = view.getByLabelText(copy.roomCodeLabel);
  for (const input of [name, code])
    expect(input.props.placeholderTextColor).toBe(theme.colors.textMuted);
});

test("a focused field shows a walnut border, and the caret is not system blue", async () => {
  jest.mocked(turnstileSiteKey).mockReturnValue("");
  const view = await render(<Lobby onJoin={jest.fn()} />);
  const border = (testID: string) =>
    StyleSheet.flatten(view.getByTestId(testID).props.style).borderColor;
  await view.findByTestId("online-guest-name");
  for (const testID of ["online-guest-name", "online-room-code"]) {
    const input = view.getByTestId(testID);
    expect(input.props.selectionColor).toBe(theme.palette.walnut);
    expect(input.props.cursorColor).toBe(theme.palette.walnut);
    expect(border(testID)).toBe("transparent");
    await fireEvent(input, "focus");
    expect(border(testID)).toBe(theme.palette.walnut);
    await fireEvent(view.getByTestId(testID), "blur");
    expect(border(testID)).toBe("transparent");
  }
  // A refused field is outlined in the error colour until it is edited.
  await fireEvent.press(view.getByText(copy.createRoom));
  expect(border("online-guest-name")).toBe(theme.colors.danger);
  await fireEvent.changeText(view.getByTestId("online-guest-name"), "M");
  expect(border("online-guest-name")).toBe("transparent");
});

test("the return key joins from the code field, and from the name field once a code is in place", async () => {
  const onJoin = jest.fn();
  const view = await render(<Lobby onJoin={onJoin} />);
  const name = await view.findByTestId("online-guest-name");
  const code = view.getByTestId("online-room-code");
  expect(code.props.returnKeyType).toBe("go");
  // Without a code the name field only closes the keyboard.
  expect(name.props.returnKeyType).toBe("done");
  await fireEvent.changeText(name, "Marti");
  await fireEvent(view.getByTestId("online-guest-name"), "submitEditing");
  expect(view.queryByRole("alert")).toBeNull();
  expect(onJoin).not.toHaveBeenCalled();

  await fireEvent.changeText(code, "abcdefgh");
  expect(view.getByTestId("online-guest-name").props.returnKeyType).toBe("go");
  await fireEvent(view.getByTestId("online-room-code"), "submitEditing");
  await waitFor(() => expect(onJoin).toHaveBeenCalledTimes(1));
  expect(onJoin.mock.calls[0][0]).toMatchObject({
    roomCode,
    seat: { kind: "guest", displayName: "Marti" },
  });
  expect(wire).not.toHaveBeenCalled();
});

test("an invited guest types a name and joins with the return key", async () => {
  const onJoin = jest.fn();
  const view = await render(<Lobby code={roomCode} onJoin={onJoin} />);
  const name = await view.findByTestId("online-guest-name");
  await fireEvent(name, "submitEditing");
  expect(view.getByTestId("online-error-name")).toHaveTextContent(
    copy.errors.nameRequired,
  );
  await fireEvent.changeText(view.getByTestId("online-guest-name"), "Marti");
  await fireEvent(view.getByTestId("online-guest-name"), "submitEditing");
  await waitFor(() => expect(onJoin).toHaveBeenCalledTimes(1));
  expect(onJoin.mock.calls[0][0].roomCode).toBe(roomCode);
});

const savedName = "shaxda:online:guest-name:v1";

test("a guest name that entered a room is there on the next visit", async () => {
  jest.mocked(turnstileSiteKey).mockReturnValue("");
  const onJoin = jest.fn();
  const first = await render(<Lobby onJoin={onJoin} />);
  const name = await first.findByTestId("online-guest-name");
  expect(name.props.value).toBe("");
  // A refused name is not kept.
  await fireEvent.changeText(name, "xaar");
  await fireEvent.press(first.getByText(copy.createRoom));
  expect(await AsyncStorage.getItem(savedName)).toBeNull();
  await fireEvent.changeText(first.getByTestId("online-guest-name"), " Marti ");
  await fireEvent.press(first.getByText(copy.createRoom));
  await waitFor(() => expect(onJoin).toHaveBeenCalledTimes(1));
  expect(await AsyncStorage.getItem(savedName)).toBe("Marti");
  await first.unmount();

  // The name is not account data: it is offered again to any guest on this
  // device, also after a sign-out.
  const next = await render(<Lobby onJoin={onJoin} />);
  await waitFor(() =>
    expect(next.getByTestId("online-guest-name").props.value).toBe("Marti"),
  );
  await fireEvent.press(next.getByText(copy.createRoom));
  await waitFor(() => expect(onJoin).toHaveBeenCalledTimes(2));
  expect(onJoin.mock.lastCall[0].seat).toEqual({
    kind: "guest",
    displayName: "Marti",
  });
});

test("a saved name never replaces a name that is being typed", async () => {
  await AsyncStorage.setItem(savedName, "Marti");
  let release = (_value: string | null) => {};
  jest.spyOn(AsyncStorage, "getItem").mockReturnValueOnce(
    new Promise<string | null>((resolve) => {
      release = resolve;
    }),
  );
  const view = await render(<Lobby onJoin={jest.fn()} />);
  await fireEvent.changeText(
    await view.findByTestId("online-guest-name"),
    "Cali",
  );
  await act(async () => release("Marti"));
  expect(view.getByTestId("online-guest-name").props.value).toBe("Cali");
});

test("a device that cannot store the name still plays", async () => {
  jest.mocked(turnstileSiteKey).mockReturnValue("");
  jest.spyOn(AsyncStorage, "getItem").mockRejectedValueOnce(new Error("disk"));
  jest.spyOn(AsyncStorage, "setItem").mockRejectedValueOnce(new Error("disk"));
  const onJoin = jest.fn();
  const view = await render(<Lobby onJoin={onJoin} />);
  const name = await view.findByTestId("online-guest-name");
  expect(name.props.value).toBe("");
  await fireEvent.changeText(name, "Marti");
  await fireEvent.press(view.getByText(copy.createRoom));
  await waitFor(() => expect(onJoin).toHaveBeenCalledTimes(1));
  expect(view.queryByRole("alert")).toBeNull();
});

test("the form avoids the keyboard; the Turnstile sheet stays outside it", async () => {
  jest.mocked(turnstileSiteKey).mockReturnValue("test-key");
  const view = await render(<Lobby onJoin={jest.fn()} />);
  await fireEvent.changeText(
    await view.findByTestId("online-guest-name"),
    "Marti",
  );
  const form = view.getByTestId("online-form");
  // jest-expo runs as iOS, where the view pads its bottom by the keyboard.
  expect(StyleSheet.flatten(form.props.style)).toEqual({
    flex: 1,
    paddingBottom: 0,
  });
  for (const testID of ["online-guest-name", "online-room-code"])
    expect(within(form).getByTestId(testID)).toBeTruthy();
  await fireEvent.press(view.getByText(copy.createRoom));
  const hidden = { includeHiddenElements: true };
  expect(view.getByTestId("turnstile", hidden)).toBeTruthy();
  expect(
    within(view.getByTestId("online-form", hidden)).queryByTestId(
      "turnstile",
      hidden,
    ),
  ).toBeNull();
});

test("copy uses the code alone; sharing uses the room URL", async () => {
  const share = jest
    .spyOn(Share, "share")
    .mockResolvedValue({ action: Share.sharedAction, activityType: undefined });
  try {
    const view = await render(<InviteActions code={roomCode} />);
    await fireEvent.press(view.getByText(messages.so.onlineGame.copyLink));
    expect(Clipboard.setStringAsync).toHaveBeenCalledWith(roomCode);
    await fireEvent.press(
      view.getByText(siteContent.so.progression.share.invite),
    );
    expect(share).toHaveBeenCalledWith({
      message: "http://localhost:5173/online?room=ABCDEFGH",
    });
  } finally {
    share.mockRestore();
  }
});

function stubIdentityResponse(identity: object) {
  setAuthTokenSource({
    getToken: async () => "session",
    clear: async () => {},
  });
  wire.mockResolvedValueOnce({
    ok: true,
    status: 200,
    json: async () => identity,
  });
}

test("a linked complete account enters the assigned room without creating another room", async () => {
  stubIdentityResponse(complete);
  const onJoin = jest.fn();
  await render(<Lobby code={roomCode} onJoin={onJoin} />);
  await waitFor(() =>
    expect(onJoin).toHaveBeenCalledWith({
      roomCode,
      guestId: "device-id",
      seat: { kind: "account" },
    }),
  );
  expect(wire).toHaveBeenCalledTimes(1);
});

test("a complete account with quick match enabled can open the search screen", async () => {
  stubIdentityResponse({ ...complete, quickMatch: true });
  const onJoin = jest.fn();
  const view = await render(<Lobby onJoin={onJoin} />);
  await fireEvent.press(
    await view.findByRole("button", { name: quickMatch.start }),
  );
  expect(mockPush).toHaveBeenCalledWith("/quickmatch");
  expect(onJoin).not.toHaveBeenCalled();
});

test.each([
  complete,
  { ...complete, quickMatch: false },
  { status: "incomplete", quickMatch: true },
  { status: "signedOut", quickMatch: true },
])("hides quick match for $status with flag $quickMatch", async (identity) => {
  stubIdentityResponse(identity);
  const view = await render(<Lobby onJoin={jest.fn()} />);
  await waitFor(() => expect(view.queryByText(copy.form.busy)).toBeNull());
  expect(view.queryByText(quickMatch.start)).toBeNull();
});

/** Where each of these first appears on the screen, top to bottom. */
function order(view: Awaited<ReturnType<typeof render>>, ...marks: string[]) {
  const tree = JSON.stringify(view.toJSON());
  const places = marks.map((mark) => tree.indexOf(JSON.stringify(mark)));
  expect(places).not.toContain(-1);
  return places;
}
const sorted = (places: number[]) => [...places].sort((a, b) => a - b);

test("a filtered guest name is refused locally, under the name field and above the terms line", async () => {
  const onJoin = jest.fn();
  const view = await render(<Lobby code={roomCode} onJoin={onJoin} />);
  await fireEvent.changeText(
    await view.findByLabelText(copy.nameLabel),
    "xaar",
  );
  expect(view.getByTestId("terms-line-link")).toBeTruthy();
  await fireEvent.press(view.getByText(copy.joinRoom));
  expect(view.getByTestId("online-error-name")).toHaveTextContent(
    siteContent.so.accountErrors.reserved,
  );
  // The reason sits with the name; the terms stay in view below it.
  const places = order(
    view,
    "online-guest-name",
    "online-error-name",
    "terms-line-link",
    copy.createRoom,
  );
  expect(places).toEqual(sorted(places));
  expect(onJoin).not.toHaveBeenCalled();
});

test("a missing name is reported under the name field and goes away on typing", async () => {
  jest.mocked(turnstileSiteKey).mockReturnValue("");
  const onJoin = jest.fn();
  const view = await render(<Lobby onJoin={onJoin} />);
  const name = await view.findByTestId("online-guest-name");
  await fireEvent.press(view.getByText(copy.createRoom));
  expect(view.getByRole("alert")).toHaveTextContent(copy.errors.nameRequired);
  const places = order(
    view,
    "online-guest-name",
    "online-error-name",
    "terms-line-link",
  );
  expect(places).toEqual(sorted(places));
  // Typing the code does not answer a question about the name.
  await fireEvent.changeText(view.getByLabelText(copy.roomCodeLabel), "AB");
  expect(view.getByText(copy.errors.nameRequired)).toBeTruthy();
  await fireEvent.changeText(name, "M");
  expect(view.queryByText(copy.errors.nameRequired)).toBeNull();
  expect(view.queryByRole("alert")).toBeNull();
  expect(onJoin).not.toHaveBeenCalled();
  expect(wire).not.toHaveBeenCalled();
});

test("a code that cannot be a room is reported under the code field and goes away on typing", async () => {
  const onJoin = jest.fn();
  const view = await render(<Lobby onJoin={onJoin} />);
  await fireEvent.changeText(
    await view.findByTestId("online-guest-name"),
    "Marti",
  );
  const code = view.getByLabelText(copy.roomCodeLabel);
  await fireEvent.changeText(code, "abc");
  await fireEvent.press(view.getByText(copy.joinRoom));
  expect(view.getByTestId("online-error-code")).toHaveTextContent(
    copy.errors.roomNotFound,
  );
  const places = order(
    view,
    copy.roomCodeLabel,
    "online-error-code",
    copy.joinRoom,
  );
  expect(places).toEqual(sorted(places));
  await fireEvent.changeText(code, "abcd");
  expect(view.queryByRole("alert")).toBeNull();
  expect(onJoin).not.toHaveBeenCalled();
});

test.each([
  ["a guest", { status: "signedOut" }, copy.nameLabel],
  ["an account", complete, `${copy.identity.completePrefix} ciyaar_a`],
])(
  "%s sees a title that fits guests and accounts",
  async (_who, identity, line) => {
    stubIdentityResponse(identity);
    const view = await render(<Lobby onJoin={jest.fn()} />);
    await view.findByText(line);
    expect(view.getByRole("header", { name: appLobby.heading })).toBeTruthy();
    // "Ciyaar marti ah" told a signed-in player they were a guest.
    expect(view.queryByText(copy.heading)).toBeNull();
  },
);

test("a guest meets the name, then the terms, then 'create a room', then the code", async () => {
  jest.mocked(turnstileSiteKey).mockReturnValue("");
  const view = await render(<Lobby onJoin={jest.fn()} />);
  await view.findByTestId("online-guest-name");
  const places = order(
    view,
    "online-guest-name",
    "terms-line-link",
    copy.createRoom,
    copy.roomCodeLabel,
    copy.joinRoom,
  );
  expect(places).toEqual(sorted(places));
});

test("a signed-in player chooses the kind of game and creates a room before the code", async () => {
  stubIdentityResponse(complete);
  const view = await render(<Lobby onJoin={jest.fn()} />);
  await view.findByText(`${copy.identity.completePrefix} ciyaar_a`);
  expect(view.queryByTestId("terms-line-link")).toBeNull();
  const places = order(
    view,
    messages.so.ratedPlay.create.legend,
    copy.createRoom,
    copy.roomCodeLabel,
    copy.joinRoom,
  );
  expect(places).toEqual(sorted(places));
});
