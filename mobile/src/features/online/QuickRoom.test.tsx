import { act, waitFor } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";
import { messages } from "@shaxda/i18n";
import { quickMatch } from "@shaxda/i18n/quick-match";
import { quickMatchClient } from "@/features/quickmatch/runtime";
import { setAuthTokenSource } from "@/net/session";
import OnlineScreen from "../../../app/online";

// Allow the real Expo navigator to mount on slower CI runners.
jest.setTimeout(60_000);

jest.mock("react-native-webview", () => ({
  WebView: jest.requireActual("react-native").View,
}));
jest.mock("@/features/quickmatch/runtime", () => ({
  quickMatchClient: {
    roomJoined: jest.fn(),
    roomReady: jest.fn(),
    roomCancelled: jest.fn(),
  },
}));
jest.mock("@/net/invite", () => ({
  ...jest.requireActual("@/net/invite"),
  guestId: async () => "device-guest",
}));

const code = "ABCDEFGH";
const originalSocket = globalThis.WebSocket;
const originalFetch = globalThis.fetch;
const joinTicket = "fresh.join";

async function openRoom() {
  const socket = {
    send: jest.fn(),
    close: jest.fn(),
    onopen: null as (() => Promise<void>) | null,
    onmessage: null as ((event: { data: string }) => void) | null,
    onclose: null as ((event: { code: number; reason: string }) => void) | null,
  };
  const connect = jest.fn(() => socket);
  globalThis.WebSocket = connect as unknown as typeof WebSocket;
  const http = jest.fn(async (_url: string, init: RequestInit) => {
    const body =
      init.method === "GET"
        ? {
            status: "complete",
            quickMatch: true,
            account: {
              username: "ciyaar_a",
              avatar: {
                mode: "initial",
                imageUrl: null,
                color: "#654321",
                initial: "C",
              },
            },
          }
        : { ticket: joinTicket, expiresAt: Date.now() + 90000 };
    return new Response(JSON.stringify(body));
  });
  globalThis.fetch = http as typeof fetch;
  setAuthTokenSource({
    getToken: async () => "session",
    clear: async () => {},
  });
  function receive(frame: object) {
    return act(() =>
      socket.onmessage!({ data: JSON.stringify({ v: 1, ...frame }) }),
    );
  }
  const screen = await renderRouter(
    { online: OnlineScreen },
    { initialUrl: "/online?room=" + code },
  );
  await waitFor(() =>
    expect(connect).toHaveBeenCalledWith(
      "ws://localhost:8787/rooms/" + code + "/ws",
    ),
  );
  await act(() => socket.onopen!());
  return { socket, http, receive, screen };
}
afterEach(() => {
  globalThis.WebSocket = originalSocket;
  globalThis.fetch = originalFetch;
  setAuthTokenSource(null);
  jest.clearAllMocks();
});

const joined = {
  type: "joined",
  roomCode: code,
  slot: "A",
  guestId: "device-guest",
};
const status = {
  type: "matchStatus",
  roomCode: code,
  idleSlot: null,
  claimReason: null,
  claimableBy: null,
};

test("the assigned room obtains its own join ticket and settles only on two quick-room connections", async () => {
  const { http, socket, receive } = await openRoom();
  expect(http).toHaveBeenLastCalledWith(
    "http://localhost:5173/api/online/identity",
    expect.objectContaining({
      method: "POST",
      body: JSON.stringify({ action: "join", roomCode: code }),
      headers: expect.objectContaining({ Authorization: "Bearer session" }),
    }),
  );
  expect(JSON.parse(socket.send.mock.calls[0][0])).toEqual({
    v: 1,
    type: "joinRoom",
    roomCode: code,
    guestId: joined.guestId,
    identityTicket: joinTicket,
  });
  expect(quickMatchClient.roomJoined).not.toHaveBeenCalled();
  await receive(joined);
  expect(quickMatchClient.roomJoined).toHaveBeenCalledWith(code);
  await receive({
    ...status,
    mode: "quick",
    connections: { A: true, B: false },
  });
  await receive({
    ...status,
    mode: "invite",
    connections: { A: true, B: true },
  });
  expect(quickMatchClient.roomReady).not.toHaveBeenCalled();
  await receive({
    ...status,
    mode: "quick",
    connections: { A: true, B: true },
  });
  expect(quickMatchClient.roomReady).toHaveBeenCalledWith(code);
});

test.each(["error and close", "close only"])(
  "a no-show reported by %s closes the room and leaves recovery to the queue",
  async (delivery) => {
    const { receive, socket, screen } = await openRoom();
    await receive(joined);
    if (delivery === "error and close")
      await receive({
        type: "error",
        code: "quickCancelled",
        message: "quickCancelled",
      });
    await act(() => socket.onclose!({ code: 4000, reason: "quickCancelled" }));
    expect(quickMatchClient.roomCancelled).toHaveBeenCalledTimes(1);
    expect(quickMatchClient.roomCancelled).toHaveBeenCalledWith(code);
    expect(quickMatchClient.roomReady).not.toHaveBeenCalled();
    expect(screen.getByText(quickMatch.quickCancelled)).toBeVisible();
    const copy = messages.so.onlineGame;
    expect(
      screen.getByText(copy.connectionLabel + " · " + copy.connection.closed),
    ).toBeVisible();
  },
);
