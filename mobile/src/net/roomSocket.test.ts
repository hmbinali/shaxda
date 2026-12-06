import { clientMessageSchema, type ClientMessage } from "@shaxda/shared";
import { createInitialState } from "@shaxda/game-engine";
import { RoomSocket } from "./roomSocket";
import type { RoomInvite } from "./invite";
import { setAuthTokenSource } from "./session";
const code = "ABCDEFGH";
const guest: RoomInvite = {
  roomCode: code,
  guestId: "guest-device",
  seat: { kind: "guest", displayName: "Marti" },
};
class Socket {
  static OPEN = 1;
  static instances: Socket[] = [];
  readyState = 1;
  frames: ClientMessage[] = [];
  onopen?: () => Promise<void>;
  onmessage?: (event: { data: string }) => void;
  onclose?: (event: { code: number; reason: string }) => void;
  close = jest.fn();
  constructor(readonly url: string) {
    Socket.instances.push(this);
  }
  send(data: string) {
    this.frames.push(clientMessageSchema.parse(JSON.parse(data)));
  }
  emit(body: object) {
    this.onmessage?.({
      data: JSON.stringify({ v: 1, roomCode: code, ...body }),
    });
  }
  restore() {
    this.emit({ type: "joined", slot: "B", guestId: guest.guestId });
    this.emit({ type: "state", state: createInitialState("B") });
  }
}
const originalSocket = globalThis.WebSocket;
const originalFetch = globalThis.fetch;
const events = { status: jest.fn(), error: jest.fn(), message: jest.fn() };
const command = {
  type: "gameAction",
  action: { type: "place", point: "O1", player: "B" },
} as const;
beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  Socket.instances = [];
  globalThis.WebSocket = Socket as unknown as typeof WebSocket;
});
afterEach(() => {
  jest.useRealTimers();
  globalThis.WebSocket = originalSocket;
  globalThis.fetch = originalFetch;
  setAuthTokenSource(null);
});

test("gate sends on the authoritative board; reconnect uses the same guest id and ignores stale socket events", async () => {
  const client = new RoomSocket(guest, events);
  client.open();
  const first = Socket.instances[0];
  await first.onopen?.();
  expect(first.frames).toEqual([
    {
      v: 1,
      type: "joinRoom",
      roomCode: code,
      guestId: guest.guestId,
      displayName: "Marti",
    },
  ]);
  expect(client.send(command, 1)).toBe(false);
  first.restore();
  expect(client.send(command, 1)).toBe(true);
  first.onclose?.({ code: 1006, reason: "" });
  expect(client.send(command, 1)).toBe(false);
  jest.advanceTimersByTime(1000);
  const second = Socket.instances[1];
  await second.onopen?.();
  expect(second.frames).toEqual([first.frames[0]]);
  first.restore();
  expect(client.send(command, 1)).toBe(false);
  second.restore();
  expect(client.send(command, 2)).toBe(true);
  expect(second.frames[1]).toMatchObject({ matchNumber: 2 });
  client.suspend();
  jest.advanceTimersByTime(60000);
  expect(Socket.instances).toHaveLength(2);
  client.open();
  expect(Socket.instances).toHaveLength(3);
  client.close();
});

test("account resume mints a fresh room-bound ticket and cannot downgrade on failure", async () => {
  setAuthTokenSource({
    getToken: async () => "private-session",
    clear: async () => {},
  });
  const fetchTicket = jest.fn().mockImplementation(async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      ticket: "fresh." + fetchTicket.mock.calls.length,
      expiresAt: Date.now() + 90000,
    }),
  }));
  globalThis.fetch = fetchTicket;
  const client = new RoomSocket(
    { ...guest, seat: { kind: "account" } },
    events,
  );
  client.open();
  const one = Socket.instances[0];
  await one.onopen?.();
  one.restore();
  client.suspend();
  client.open();
  const two = Socket.instances[1];
  await two.onopen?.();
  expect(one.frames[0]).toMatchObject({ identityTicket: "fresh.1" });
  expect(two.frames[0]).toMatchObject({ identityTicket: "fresh.2" });
  expect(
    fetchTicket.mock.calls.map(([, init]) => JSON.parse(init.body)),
  ).toEqual([
    { action: "join", roomCode: code },
    { action: "reconnect", roomCode: code },
  ]);
  expect(one.url).toBe("ws://localhost:8787/rooms/ABCDEFGH/ws");
  expect(JSON.stringify(two.frames)).not.toContain("private-session");
  client.suspend();
  client.open();
  const three = Socket.instances[2];
  fetchTicket.mockRejectedValueOnce(new Error("identityUnavailable"));
  await three.onopen?.();
  expect(three.frames).toHaveLength(0);
  expect(events.status).toHaveBeenLastCalledWith("closed");
});

test.each([
  [4001, "replaced", "replaced"],
  [1001, "Room expired.", "closed"],
] as const)(
  "terminal close %d does not reclaim a seat on foreground",
  async (code, reason, status) => {
    const client = new RoomSocket(guest, events);
    client.open();
    Socket.instances[0].onclose?.({ code, reason });
    client.suspend();
    client.open();
    jest.runAllTimers();
    expect(Socket.instances).toHaveLength(1);
    expect(events.status).toHaveBeenLastCalledWith(status);
  },
);

test("wrong-room and malformed snapshots never reach the board", () => {
  for (const frame of [
    { type: "state", state: {} },
    { type: "state", roomCode: "JKLMNPQR", state: createInitialState("A") },
  ]) {
    const client = new RoomSocket(guest, events);
    client.open();
    Socket.instances.at(-1)!.emit(frame);
  }
  expect(events.message).not.toHaveBeenCalled();
  expect(events.error.mock.calls).toEqual([
    ["invalidMessage"],
    ["roomMismatch"],
  ]);
});

test("a network drop during ticket issuance retries with a fresh ticket and never sends a guest join", async () => {
  setAuthTokenSource({
    getToken: async () => "private-session",
    clear: async () => {},
  });
  globalThis.fetch = jest
    .fn()
    .mockRejectedValueOnce(new TypeError("Network request failed"))
    .mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        ticket: "fresh.join",
        expiresAt: Date.now() + 90000,
      }),
    });
  const client = new RoomSocket(
    { ...guest, seat: { kind: "account" } },
    events,
  );
  client.open();
  await Socket.instances[0].onopen?.();
  expect(Socket.instances[0].frames).toEqual([]);
  jest.advanceTimersByTime(1000);
  await Socket.instances[1].onopen?.();
  expect(Socket.instances[1].frames).toEqual([
    {
      v: 1,
      type: "joinRoom",
      guestId: guest.guestId,
      roomCode: code,
      identityTicket: "fresh.join",
    },
  ]);
  client.close();
});
