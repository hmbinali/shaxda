import { act, fireEvent, render, waitFor } from "@testing-library/react-native";
import type { ReactNode } from "react";
import {
  ActionSheetIOS,
  Alert,
  Linking,
  Platform,
  type AlertButton,
} from "react-native";
import * as Clipboard from "expo-clipboard";
import { messages } from "@shaxda/i18n";
import { appGame } from "@shaxda/i18n/app-game";
import { CONTACT_EMAIL, moderation } from "@shaxda/i18n/moderation";
import { applyAction, createInitialState } from "@shaxda/game-engine";
import { serverMessageSchema } from "@shaxda/shared";
import { responseFixtures as f } from "@shaxda/shared/api";
import { RoomSocket } from "@/net/roomSocket";
import { webOrigin } from "@/net/origins";
import { setAuthTokenSource } from "@/net/session";
import { Room } from "@/features/online/Room";
import { RecordsProvider } from "@/features/records/resource";
import { liveFixtureClient } from "@/features/records/testing/fixtureFetch";
import { fixtureTransport } from "@/features/records/fixtures";
import { ProfileScreen } from "@/features/records/ProfileScreen";
import { profile as profileCopy } from "@shaxda/i18n/records";
import { choose, reportEmailUrl, reportPlayer } from "./actions";
import { isBlocked, refreshBlocks, saveBlock } from "./blocks";

jest.mock("@/net/roomSocket");
jest.mock("expo-clipboard", () => ({ setStringAsync: jest.fn() }));
jest.mock("@/board", () => ({
  ...jest.requireActual("@/board"),
  Board: jest.fn(() => null),
}));
jest.mock("expo-router", () => ({
  Link: ({ children }: { children: ReactNode }) => children,
  Redirect: () => null,
}));

type Wire = { method: string; path: string; body: unknown };
let wire: Wire[] = [];
let blocked: string[] = [];
let respond: (call: Wire) => Response | undefined = () => undefined;
const sheet = jest.spyOn(ActionSheetIOS, "showActionSheetWithOptions");
const alert = jest.spyOn(Alert, "alert");
const openURL = jest.spyOn(Linking, "openURL");

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status });
}
function signIn(token: string | null = "fixture-session") {
  setAuthTokenSource({ getToken: async () => token, clear: jest.fn() });
}
/** The next action sheet picks this index (the last index cancels). */
function pick(index: number) {
  sheet.mockImplementationOnce((_, done) => done(index));
}
/** Press the destructive button of the block confirmation. */
function confirmBlocks() {
  alert.mockImplementation((title, _message, buttons?: AlertButton[]) => {
    if (title === moderation.blockTitle)
      buttons?.find((button) => button.style === "destructive")?.onPress?.();
  });
}

beforeEach(() => {
  wire = [];
  blocked = [];
  respond = () => undefined;
  sheet.mockReset();
  alert.mockReset();
  openURL.mockReset().mockResolvedValue(undefined);
  jest.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
    const url = new URL(String(input));
    const call = {
      method: init?.method ?? "GET",
      path: url.pathname,
      body: init?.body ? JSON.parse(String(init.body)) : undefined,
    };
    wire.push(call);
    const custom = respond(call);
    if (custom) return custom;
    if (call.path === "/api/v1/me/blocks")
      return json({ blocked: blocked.map((username) => ({ username })) });
    return json({ error: { code: "player-not-found" } }, 404);
  });
});
afterEach(async () => {
  setAuthTokenSource(null);
  await refreshBlocks();
  jest.mocked(globalThis.fetch).mockRestore();
});

describe("block list", () => {
  test("keeps the account's list and drops it once signed out", async () => {
    signIn();
    blocked = ["xamdi"];
    await refreshBlocks();
    expect(isBlocked("xamdi")).toBe(true);
    expect(isBlocked("hodan")).toBe(false);
    expect(wire).toEqual([
      { method: "GET", path: "/api/v1/me/blocks", body: undefined },
    ]);
    expect(jest.mocked(fetch).mock.calls[0][0]).toBe(
      webOrigin() + "/api/v1/me/blocks",
    );

    signIn(null);
    wire = [];
    await refreshBlocks();
    expect(isBlocked("xamdi")).toBe(false);
    expect(wire).toEqual([]);
  });

  test("a server failure keeps what the session knew", async () => {
    signIn();
    blocked = ["xamdi"];
    await refreshBlocks();
    respond = () => json({ error: { code: "service-unavailable" } }, 503);
    await refreshBlocks();
    expect(isBlocked("xamdi")).toBe(true);
  });

  test("saves under the current username and reports the cap", async () => {
    signIn();
    respond = ({ method }) =>
      method === "PUT"
        ? json({ username: "new_name", blocked: true })
        : undefined;
    await expect(saveBlock("old_name", true)).resolves.toBe("saved");
    expect(wire.at(-1)).toEqual({
      method: "PUT",
      path: "/api/v1/me/blocks/old_name",
      body: { blocked: true },
    });
    expect(isBlocked("new_name")).toBe(true);

    respond = () => json({ error: { code: "block-limit" } }, 409);
    await expect(saveBlock("hodan", true)).resolves.toBe("limit");
    expect(isBlocked("hodan")).toBe(false);

    respond = () => json({ username: "new_name", blocked: false });
    await expect(saveBlock("new_name", false)).resolves.toBe("saved");
    expect(isBlocked("new_name")).toBe(false);
  });
});

describe("reports", () => {
  const account = {
    name: "@xamdi",
    target: { kind: "account", username: "xamdi" },
    context: "profile",
  } as const;
  const guest = {
    name: "Geel",
    roomCode: "ABCD2345",
    target: { kind: "guest", displayName: "Geel", roomCode: "ABCD2345" },
    context: "room",
  } as const;

  test("an account reports through the API with a fixed reason", async () => {
    signIn();
    respond = ({ path }) =>
      path === "/api/v1/reports" ? json({ received: true }) : undefined;
    pick(1);
    await reportPlayer(account);
    const [options] = sheet.mock.calls[0]!;
    expect(options.options).toEqual([
      moderation.reasons.name,
      moderation.reasons.behaviour,
      moderation.reasons.other,
      moderation.cancel,
    ]);
    expect(options.message).toContain(CONTACT_EMAIL);
    expect(wire).toEqual([
      {
        method: "POST",
        path: "/api/v1/reports",
        body: {
          target: { kind: "account", username: "xamdi" },
          context: "profile",
          reason: "behaviour",
        },
      },
    ]);
    expect(alert).toHaveBeenCalledWith(moderation.reportReceived);
    expect(openURL).not.toHaveBeenCalled();
  });

  test("a guest gets an email draft naming the player and the room", async () => {
    pick(0);
    await reportPlayer(guest);
    expect(wire).toEqual([]);
    const url = new URL(openURL.mock.calls[0]![0]);
    expect(url.protocol + url.pathname).toBe("mailto:" + CONTACT_EMAIL);
    expect(url.searchParams.get("subject")).toBe(
      "Warbixin ciyaaryahan: Geel (qolka ABCD2345)",
    );
    expect(url.searchParams.get("body")).toBe(moderation.reasons.name);
    expect(openURL.mock.calls[0]![0]).toBe(reportEmailUrl(guest, "name"));
  });

  test("a failed request falls back to email; the daily limit does not", async () => {
    signIn();
    respond = () => json({ error: { code: "service-unavailable" } }, 503);
    pick(2);
    await reportPlayer(account);
    expect(openURL).toHaveBeenCalledWith(reportEmailUrl(account, "other"));

    openURL.mockClear();
    respond = () => json({ error: { code: "report-limit" } }, 429);
    pick(2);
    await reportPlayer(account);
    expect(alert).toHaveBeenCalledWith(moderation.reportLimit);
    expect(openURL).not.toHaveBeenCalled();
  });

  test("cancelling sends nothing, and no mail app shows the address", async () => {
    signIn();
    pick(3);
    await reportPlayer(account);
    expect(wire).toEqual([]);
    expect(openURL).not.toHaveBeenCalled();

    openURL.mockRejectedValueOnce(new Error("no mail app"));
    pick(0);
    await reportPlayer({ ...guest, target: null });
    // Nothing was sent, so the alert lets the player copy the address.
    const [title, , buttons] = alert.mock.calls.at(-1)!;
    expect(title).toBe(moderation.reportByEmail);
    expect(buttons?.map((button) => button.text)).toEqual([
      appGame.moderation.copyAddress,
      appGame.moderation.close,
    ]);
    buttons?.[0]?.onPress?.();
    expect(Clipboard.setStringAsync).toHaveBeenCalledWith(CONTACT_EMAIL);
  });

  test("Android uses a dialog; three choices cancel by tapping outside", async () => {
    const os = jest.replaceProperty(Platform, "OS", "android");
    alert.mockImplementationOnce((_title, _message, buttons) =>
      buttons?.[1]?.onPress?.(),
    );
    await expect(
      choose("t", [{ label: "a" }, { label: "b" }, { label: "c" }]),
    ).resolves.toBe(1);
    expect(alert.mock.calls[0]![2]).toHaveLength(3);
    alert.mockImplementationOnce((_title, _message, buttons) =>
      buttons?.at(-1)?.onPress?.(),
    );
    await expect(choose("t", [{ label: "a" }])).resolves.toBeNull();
    expect(alert.mock.calls[1]![2]?.at(-1)?.style).toBe("cancel");
    expect(sheet).not.toHaveBeenCalled();
    os.restore();
  });
});

describe("profile", () => {
  const username = f.profile.profile.username;
  function show() {
    return render(
      <RecordsProvider
        client={liveFixtureClient(fixtureTransport("signedOut"))}
      >
        <ProfileScreen username={username} days={30} onDaysChange={jest.fn()} />
      </RecordsProvider>,
    );
  }

  test("someone else's profile offers report and block", async () => {
    signIn();
    const screen = await show();
    expect(await screen.findByTestId("profile-block")).toBeTruthy();
    expect(screen.getByText(profileCopy.overview.title)).toBeTruthy();
    pick(3);
    await fireEvent.press(screen.getByTestId("profile-report"));
    expect(sheet).toHaveBeenCalledTimes(1);

    confirmBlocks();
    respond = ({ method }) =>
      method === "PUT" ? json({ username, blocked: true }) : undefined;
    await fireEvent.press(screen.getByTestId("profile-block"));
    expect(await screen.findByText(moderation.blockedProfile)).toBeTruthy();
    expect(screen.queryByText(profileCopy.overview.title)).toBeNull();
  });

  test("a blocked profile hides its name and can be unblocked", async () => {
    signIn();
    blocked = [username];
    const screen = await show();
    expect(await screen.findByText(moderation.blockedProfile)).toBeTruthy();
    expect(screen.getByText(moderation.blockedName)).toBeTruthy();
    expect(screen.queryByText("@" + username)).toBeNull();
    respond = ({ method }) =>
      method === "PUT" ? json({ username, blocked: false }) : undefined;
    await fireEvent.press(screen.getByTestId("profile-unblock"));
    expect(await screen.findByText(profileCopy.overview.title)).toBeTruthy();
    expect(wire.at(-1)).toMatchObject({ body: { blocked: false } });
  });

  test("signed out, a profile can be reported but not blocked", async () => {
    const screen = await show();
    expect(await screen.findByTestId("profile-report")).toBeTruthy();
    expect(screen.queryByTestId("profile-block")).toBeNull();
  });
});

describe("online room", () => {
  const roomCode = "ABCDEFGH";
  const guestId = "device-guest";
  const copy = messages.so.onlineGame;
  const accounts = {
    A: { kind: "account", username: "ciyaar_a" },
    B: { kind: "account", username: "ciyaar_b" },
  };
  const guests = {
    A: { displayName: "Marti A" },
    B: { displayName: "Marti B" },
  };
  const send = jest.fn(() => true);

  async function open(account: boolean) {
    jest.mocked(RoomSocket.prototype.send).mockImplementation(send);
    send.mockClear();
    const onLeave = jest.fn();
    const view = await render(
      <Room
        invite={{
          guestId,
          roomCode,
          seat: account
            ? { kind: "account" }
            : { kind: "guest", displayName: "Marti B" },
          creatorRequestedRated: false,
        }}
        onLeave={onLeave}
      />,
    );
    const events = jest.mocked(RoomSocket).mock.calls.at(-1)![1];
    function frame(value: Record<string, unknown>) {
      events.message(serverMessageSchema.parse({ v: 1, roomCode, ...value }));
    }
    return { view, onLeave, frame, events };
  }
  const status = {
    type: "matchStatus",
    connections: { A: true, B: true },
    claimReason: null,
    claimableBy: null,
    idleSlot: null,
    ratedRequest: false,
    rated: null,
    mode: "invite",
    consent: { A: null, B: null },
  };

  test("a blocked account taking the other seat makes us leave and say why", async () => {
    signIn();
    blocked = ["ciyaar_a"];
    const { view, onLeave, frame, events } = await open(true);
    await act(() => {
      frame({ type: "joined", guestId, slot: "B" });
      frame({ type: "presence", players: accounts, started: false });
      events.status("connected");
    });
    await waitFor(() => expect(onLeave).toHaveBeenCalledTimes(1));
    expect(alert).toHaveBeenCalledWith(moderation.blockedJoined);
    expect(view.queryByText("ciyaar_a")).toBeNull();
    expect(view.getByText(moderation.blockedName)).toBeTruthy();
    expect(view.queryByText(moderation.playerActions)).toBeNull();
  });

  test("a blocked opponent's rematch offer is declined and never shown", async () => {
    signIn();
    blocked = ["ciyaar_a"];
    const { view, frame, events } = await open(true);
    const end = applyAction(createInitialState("A"), {
      type: "resign",
      player: "A",
    });
    if (!end.ok) throw new Error("resign failed");
    await act(() => {
      frame({ type: "joined", guestId, slot: "B" });
      frame({ type: "presence", players: accounts, started: true });
      frame(status);
      frame({
        type: "rematchStatus",
        matchNumber: 1,
        votes: { A: null, B: null },
      });
      frame({ type: "state", state: end.state });
      events.status("connected");
    });
    await waitFor(() =>
      expect(view.getAllByText(moderation.blockedName).length).toBeGreaterThan(
        0,
      ),
    );
    await act(() => {
      frame({
        type: "rematchStatus",
        matchNumber: 1,
        votes: { A: "accept", B: null },
      });
    });
    await waitFor(() =>
      expect(send).toHaveBeenCalledWith(
        { type: "rematch", vote: "decline" },
        1,
      ),
    );
    expect(view.queryByText(copy.rematch.request)).toBeNull();
  });

  test("a guest blocks a guest opponent: decline, leave, no account request", async () => {
    confirmBlocks();
    const { view, onLeave, frame, events } = await open(false);
    const end = applyAction(createInitialState("A"), {
      type: "resign",
      player: "A",
    });
    if (!end.ok) throw new Error("resign failed");
    await act(() => {
      frame({ type: "joined", guestId, slot: "B" });
      frame({ type: "presence", players: guests, started: true });
      frame(status);
      frame({
        type: "rematchStatus",
        matchNumber: 1,
        votes: { A: null, B: null },
      });
      frame({ type: "state", state: end.state });
      events.status("connected");
    });
    pick(1);
    // In a game the action sits on the opponent's seat.
    await fireEvent.press(view.getByLabelText(moderation.playerActions));
    await waitFor(() => expect(onLeave).toHaveBeenCalledTimes(1));
    expect(alert).toHaveBeenCalledWith(appGame.moderation.blocked);
    expect(send).toHaveBeenCalledWith({ type: "rematch", vote: "decline" }, 1);
    expect(wire.filter((call) => call.method !== "GET")).toEqual([]);
  });

  test("a guest reports the other guest seat by email with the room code", async () => {
    const { view, frame, events } = await open(false);
    await act(() => {
      frame({ type: "joined", guestId, slot: "B" });
      frame({ type: "presence", players: guests, started: false });
      events.status("connected");
    });
    pick(0);
    pick(1);
    // Before the game starts there are no seats yet: the action is a button.
    await fireEvent.press(view.getByText(moderation.playerActions));
    await waitFor(() => expect(openURL).toHaveBeenCalled());
    // The sheet names the player it is about.
    expect(sheet.mock.calls[0]![0].title).toBe("Marti A");
    expect(new URL(openURL.mock.calls[0]![0]).searchParams.get("subject")).toBe(
      "Warbixin ciyaaryahan: Marti A (qolka ABCDEFGH)",
    );
  });
});
