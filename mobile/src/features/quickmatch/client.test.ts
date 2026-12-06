import { QueueClient } from "./client";
import { RATED_DISCLOSURE_V } from "@shaxda/shared/rated-play";

const matched = {
  type: "matched",
  roomCode: "ABCDEFGH",
  pairId: "AAAAAAAAAAAAAAAAAAAAAA",
};
function socket() {
  const ws = {
    readyState: 0,
    send: jest.fn(),
    close: jest.fn(),
    onopen: () => {},
    onclose: () => {},
    onmessage: (() => {}) as (event: { data: unknown }) => void,
  };
  return {
    ws,
    open() {
      ws.readyState = 1;
      ws.onopen();
    },
    frame(body: object) {
      ws.onmessage({ data: JSON.stringify({ v: 1, ...body }) });
    },
  };
}
function setup() {
  const first = socket(),
    next = socket();
  const open = jest
    .fn()
    .mockReturnValueOnce(first.ws)
    .mockReturnValueOnce(next.ws);
  const ticket = jest
    .fn()
    .mockResolvedValueOnce("first.sig")
    .mockResolvedValueOnce("second.sig");
  const client = new QueueClient(open);
  return { client, first, next, ticket, open };
}
beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

it("joins once after consent, pings, cancels and releases timers on acknowledgement", async () => {
  const { client, first, ticket, open } = setup();
  client.start(ticket);
  client.start(ticket);
  await Promise.resolve();
  first.open();
  expect(open).toHaveBeenCalledTimes(1);
  expect(JSON.parse(first.ws.send.mock.calls[0][0])).toEqual({
    v: 1,
    type: "joinQueue",
    identityTicket: "first.sig",
    disclosureV: RATED_DISCLOSURE_V,
  });
  first.frame({ type: "queueStatus", state: "waiting", joinedAt: 100 });
  expect(client.snapshot()).toMatchObject({ state: "waiting", joinedAt: 100 });
  jest.advanceTimersByTime(30000);
  expect(first.ws.send).toHaveBeenLastCalledWith('{"v":1,"type":"ping"}');
  client.cancel();
  expect(first.ws.send).toHaveBeenLastCalledWith(
    '{"v":1,"type":"cancelQueue"}',
  );
  first.frame({ type: "queueStatus", state: "cancelled" });
  expect(client.snapshot()).toEqual({ state: "cancelled" });
  expect(jest.getTimerCount()).toBe(0);
});

it("takes over before seat confirmation with a fresh ticket and ignores the old socket", async () => {
  const { client, first, next, open, ticket } = setup();
  client.start(ticket);
  await Promise.resolve();
  first.open();
  first.frame(matched);
  first.ws.onclose();
  await jest.advanceTimersByTimeAsync(1000);
  next.open();
  expect(open).toHaveBeenCalledTimes(2);
  expect(JSON.parse(next.ws.send.mock.calls[0][0]).identityTicket).toBe(
    "second.sig",
  );
  next.frame(matched);
  first.frame({ type: "queueError", code: "replaced" });
  expect(client.snapshot()).toMatchObject({
    state: "matched",
    roomCode: matched.roomCode,
  });
  next.frame({
    type: "queueStatus",
    state: "waiting",
    joinedAt: 12,
    notice: "opponentNoShow",
    future: true,
  });
  expect(client.snapshot()).toMatchObject({
    state: "waiting",
    joinedAt: 12,
    notice: "opponentNoShow",
  });
  client.leave();
});
it("ignores a disconnect after room confirmation until the room reports quickCancelled", async () => {
  const { client, first, next, open, ticket } = setup();
  client.start(ticket);
  await Promise.resolve();
  first.open();
  first.frame(matched);
  client.roomJoined(matched.roomCode);
  first.ws.onclose();
  await jest.advanceTimersByTimeAsync(5000);
  expect(open).toHaveBeenCalledTimes(1);
  client.roomCancelled("ZZZZZZZZ");
  expect(jest.getTimerCount()).toBe(0);
  client.roomCancelled(matched.roomCode);
  await jest.advanceTimersByTimeAsync(1000);
  next.open();
  next.frame({
    type: "queueStatus",
    state: "waiting",
    notice: "opponentNoShow",
    joinedAt: 1,
  });
  expect(client.snapshot()).toMatchObject({ state: "waiting", joinedAt: 1 });
  next.frame(matched);
  next.frame({ type: "queueStatus", state: "settled" });
  next.ws.onclose();
  expect(client.snapshot()).toEqual({ state: "settled" });
  expect(jest.getTimerCount()).toBe(0);
});
it("ignores a mint that completes after leaving, and contains invalid or oversized frames", async () => {
  const { client, first, next, ticket, open } = setup();
  client.start(async () => "stale.sig");
  client.leave();
  await Promise.resolve();
  expect(open).not.toHaveBeenCalled();
  for (const [peer, data] of [
    [first, "{invalid"],
    [next, JSON.stringify({ v: 1, type: "pong", extra: "界".repeat(1400) })],
  ] as const) {
    client.start(ticket);
    await Promise.resolve();
    peer.open();
    peer.ws.onmessage({ data });
    expect(client.snapshot()).toEqual({
      state: "error",
      code: "invalidMessage",
    });
  }
});

it("waits for admission before sending a cancel queued during verification", async () => {
  const { client, first, ticket } = setup();
  client.start(ticket);
  await Promise.resolve();
  first.open();
  client.cancel();
  expect(first.ws.send).toHaveBeenCalledTimes(1);
  first.frame(matched);
  expect(first.ws.send).toHaveBeenLastCalledWith(
    '{"v":1,"type":"cancelQueue"}',
  );
  expect(client.snapshot().state).not.toBe("matched");
  first.frame({ type: "queueError", code: "matchExpired" });
  expect(jest.getTimerCount()).toBe(0);
});
it("releases a confirmed handoff when the room settles after the queue socket drops", async () => {
  const { client, first, ticket } = setup();
  client.start(ticket);
  await Promise.resolve();
  first.open();
  first.frame(matched);
  client.roomJoined(matched.roomCode);
  first.ws.onclose();
  client.roomReady(matched.roomCode);
  expect(client.snapshot()).toEqual({ state: "settled" });
  expect(jest.getTimerCount()).toBe(0);
});
