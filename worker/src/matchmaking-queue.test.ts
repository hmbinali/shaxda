import {
  queueClientMessageSchema,
  queueServerMessageSchema,
  type QueueServerMessage,
} from "@shaxda/shared/queue";
import {
  env,
  evictDurableObject,
  reset,
  runInDurableObject,
  SELF,
  applyD1Migrations,
  type D1Migration,
} from "cloudflare:test";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MatchmakingQueue } from "./matchmaking-queue";
import { QueueRooms } from "./queue-rooms";
import { internalPost } from "./queue-protocol";
import { verifyQueueIdentity, type QueueVerification } from "./queue-identity";
import { mintIdentityTicket } from "@shaxda/shared/identity";
import {
  joinRoomClientMessageSchema,
  serverMessageSchema,
} from "@shaxda/shared";
import { RATED_DISCLOSURE_V } from "@shaxda/shared/rated-play";

const bindings = env as {
  MATCH_QUEUE: DurableObjectNamespace;
  MATCH_COORDINATOR: DurableObjectNamespace;
  ONLINE_IDENTITY_SECRET: string;
  DB: D1Database;
  TEST_MIGRATIONS: D1Migration[];
  MATCH_ROOM: DurableObjectNamespace;
};
const flags = { RATED_PLAY_ENABLED: "true", QUICK_MATCH_ENABLED: "true" };
afterEach(async () => {
  vi.restoreAllMocks();
  await reset();
});

// Inject time and identity for deterministic lifecycle tests. Room calls use the real DOs.
function fixture(state: DurableObjectState) {
  let now = Date.now() + 86_400_000;
  const settings = { ...bindings, ...flags, ANALYTICS_ENABLED: "false" };
  const rooms = new QueueRooms(settings);
  const ratings: Record<string, number> = {};
  const verify = async (ticket: string): Promise<QueueVerification> => {
    const userId = ticket.split(".")[0]!;
    return {
      ok: true,
      payload: {
        userId,
        action: "queue",
        usernameSnapshot: "player_" + userId,
        avatarMode: "initial",
        imageUrl: null,
        rating: ratings[userId] ?? 1500,
        rd: 350,
        exp: now + 90_000,
        jti: ticket,
      },
    };
  };
  const create = () =>
    new MatchmakingQueue(state, settings, () => now, verify, rooms);
  let queue = create();
  const request = () =>
    new Request("https://test/queue/ws", { headers: { Upgrade: "websocket" } });
  const clients: WebSocket[] = [];
  async function peer() {
    const existing = new Set(state.getWebSockets());
    const response = await queue.fetch(request());
    const client = response.webSocket;
    if (!client) throw new Error("expected upgrade: " + response.status);
    const ws = state.getWebSockets().find((s) => !existing.has(s));
    if (!ws) throw new Error("missing hibernating peer");
    client.accept();
    clients.push(client);
    const frames: QueueServerMessage[] = [];
    client.addEventListener("message", (ev) => {
      frames.push(queueServerMessageSchema.parse(JSON.parse(String(ev.data))));
    });
    const send = (body: object) =>
      queue.webSocketMessage(ws, JSON.stringify({ v: 1, ...body }));
    const join = (
      id: string,
      jti = crypto.randomUUID() as string,
      disclosureV = RATED_DISCLOSURE_V,
    ) =>
      send({ type: "joinQueue", identityTicket: id + "." + jti, disclosureV });
    return { client, ws, send, join, frames };
  }
  const entries = () =>
    Array.from(
      state.storage.kv.list<{
        state: string;
        epoch: number;
        joinedAt: number;
        returnUntil: number;
      }>({ prefix: "entry:" }),
    );
  const pairs = () =>
    Array.from(
      state.storage.kv.list<{
        stage: string;
        roomCode: string;
        pairId: string;
        noShowDeadline?: number;
      }>({ prefix: "pair:" }),
    );
  return {
    peer,
    close: () => {
      for (const client of clients)
        if (client.readyState === WebSocket.OPEN) client.close();
    },
    rooms,
    state,
    ratings,
    settings,
    entries,
    pairs,
    request,
    get queue() {
      return queue;
    },
    get now() {
      return now;
    },
    advance: (ms: number) => {
      now += ms;
    },
    restart: () => {
      queue = create();
    },
  };
}
type Harness = ReturnType<typeof fixture>;
function exercise(run: (h: Harness) => Promise<void>) {
  // Host the harness in a queue object. Its sockets are hibernatable, so the
  // runtime delivers their close events to the host's own class as well; a
  // RoomCoordinator host has no webSocketClose() and logs an uncaught error.
  const host = bindings.MATCH_QUEUE.get(bindings.MATCH_QUEUE.newUniqueId());
  return runInDurableObject(host, async (_instance, state) => {
    const h = fixture(state);
    try {
      await run(h);
    } finally {
      h.close();
    }
  });
}
describe("MatchmakingQueue", () => {
  it("checks the public upgrade and origin and keeps internal paths private", async () => {
    const publicInit = await SELF.fetch("https://test/rooms", {
      method: "POST",
      body: JSON.stringify({ quick: { pairId: "AAAAAAAAAAAAAAAAAAAAAA" } }),
    });
    expect(publicInit.status).toBe(400);
    expect((await SELF.fetch("https://test/queue/ws")).status).toBe(426);
    expect(
      (
        await SELF.fetch("https://test/queue/ws", {
          headers: { Upgrade: "websocket", Origin: "https://other.test" },
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await SELF.fetch("https://test/internal/queue/room-report", {
          method: "POST",
        })
      ).status,
    ).toBe(404);
  });
  it("preserves the epoch owner's wait across restart, replacement and stale close", () =>
    exercise(async (h) => {
      const a = await h.peer();
      await a.join("a", "first");
      const joinedAt = h.now;
      expect(await h.state.storage.getAlarm()).toBeNull();
      expect(h.state.getWebSocketAutoResponse()?.request).toBe(
        '{"v":1,"type":"ping"}',
      );
      h.advance(500);
      h.restart();
      const b = await h.peer();
      await b.join("a", "second");
      await a.send({ type: "cancelQueue" });
      await h.queue.webSocketClose(a.ws);
      expect(h.entries()).toEqual([
        [
          "entry:a",
          expect.objectContaining({ epoch: 2, joinedAt, state: "waiting" }),
        ],
      ]);
      const replay = await h.peer();
      await replay.join("a", "first");
      await expect
        .poll(() => replay.frames)
        .toContainEqual({ v: 1, type: "queueError", code: "identityReplayed" });
      await b.send({ type: "cancelQueue" });
      const retry = await h.peer();
      await retry.join("a", "second");
      await expect
        .poll(() => retry.frames)
        .toContainEqual({ v: 1, type: "queueError", code: "identityReplayed" });
      expect(h.entries()).toEqual([]);
      expect(await h.state.storage.getAlarm()).toBeNull();
    }));
  it("consumes the JTI before rejecting a stale disclosure; verifies both switches", () =>
    exercise(async (h) => {
      const a = await h.peer();
      await a.join("a", "old", RATED_DISCLOSURE_V + 1);
      await expect
        .poll(() => a.frames)
        .toContainEqual({
          v: 1,
          type: "queueError",
          code: "disclosureOutdated",
        });
      const b = await h.peer();
      await b.join("a", "old");
      await expect
        .poll(() => b.frames)
        .toContainEqual({ v: 1, type: "queueError", code: "identityReplayed" });
      for (const flag of [
        "RATED_PLAY_ENABLED",
        "QUICK_MATCH_ENABLED",
      ] as const) {
        const waiter = await h.peer();
        await waiter.join("a");
        h.settings[flag] = "false";
        const denied = await h.peer();
        await denied.join("b");
        expect(h.entries()).toEqual([]);
        await expect
          .poll(() => denied.frames)
          .toContainEqual({ v: 1, type: "queueError", code: "queueDisabled" });
        h.settings[flag] = "true";
      }
    }));
  it("rejects the eleventh join in a rolling minute and accepts the exact expiry", () =>
    exercise(async (h) => {
      for (let i = 0; i < 10; i++) {
        const p = await h.peer();
        await p.join("a");
      }
      const limit = await h.peer();
      await limit.join("a");
      await expect
        .poll(() => limit.frames)
        .toContainEqual({ v: 1, type: "queueError", code: "rateLimited" });
      h.advance(60_000);
      const renewed = await h.peer();
      await renewed.join("a");
      expect(h.entries()[0]?.[1].epoch).toBe(11);
    }));
  it("validates the first frame, frame bytes, pre-join grace and rolling frame limit", () =>
    exercise(async (h) => {
      const wrong = await h.peer();
      await wrong.send({ type: "cancelQueue" });
      const big = await h.peer();
      await h.queue.webSocketMessage(big.ws, " ".repeat(4_097));
      const expired = await h.peer();
      h.advance(10_000);
      await h.queue.alarm();
      for (const peer of [wrong, big, expired])
        await expect
          .poll(() => peer.frames)
          .toContainEqual({ v: 1, type: "queueError", code: "invalidMessage" });
      const p = await h.peer();
      await p.join("a");
      for (let i = 0; i < 10; i++) await p.send({ type: "ping" });
      await expect
        .poll(() => p.frames)
        .toContainEqual({ v: 1, type: "queueError", code: "rateLimited" });
    }));
  it("pairs when both windows first admit 350, once across concurrent alarms", () =>
    exercise(async (h) => {
      h.ratings.b = 1850;
      const a = await h.peer();
      await a.join("a");
      h.advance(100_000);
      const b = await h.peer();
      await b.join("b");
      expect(await h.state.storage.getAlarm()).toBe(h.now + 20_000);
      h.advance(89_999);
      h.restart();
      await h.queue.alarm();
      expect(h.pairs()).toEqual([]);
      expect(await h.state.storage.getAlarm()).toBe(h.now + 1);
      h.advance(1);
      await Promise.all([h.queue.alarm(), h.queue.alarm()]);
      expect(h.pairs()).toHaveLength(1);
      const p = h.pairs()[0]![1];
      expect(p.stage).toBe("announced");
      const takeover = await h.peer();
      await takeover.join("a");
      await expect
        .poll(() => takeover.frames)
        .toContainEqual({
          v: 1,
          type: "matched",
          pairId: p.pairId,
          roomCode: p.roomCode,
        });
      expect(p.noShowDeadline).toBe(h.now + 45_000);
      // Both seats have arrived by the time the queue asks the room.
      vi.spyOn(h.rooms, "resolve").mockResolvedValue({ outcome: "settled" });
      h.advance(45_000);
      await h.queue.alarm();
      expect(h.entries()).toEqual([]);
      expect(h.pairs()[0]?.[1]).toEqual({
        stage: "settled",
        expiresAt: h.now + 86_400_000,
      });
      await h.queue.fetch(
        internalPost("/internal/queue/room-report", {
          pairId: p.pairId,
          event: "started",
        }),
      );
      await h.queue.fetch(
        internalPost("/internal/queue/room-report", {
          pairId: p.pairId,
          event: "completed",
        }),
      );
      expect(h.pairs()).toEqual([]);
      expect(await h.state.storage.getAlarm()).toBeNull();
    }));
  it.each([false, true])(
    "returns only a connected seat on no-show, queue socket closed: %s",
    (closed) =>
      exercise(async (h) => {
        const a = await h.peer();
        await a.join("a");
        const original = h.now;
        h.advance(1000);
        const b = await h.peer();
        await b.join("b");
        vi.spyOn(h.rooms, "resolve").mockResolvedValue({
          outcome: "cancelled",
          joined: { A: true, B: false },
        });
        if (closed) await h.queue.webSocketClose(a.ws);
        h.advance(44_999);
        h.restart();
        await h.queue.alarm();
        expect(h.rooms.resolve).not.toHaveBeenCalled();
        h.advance(1);
        await h.queue.alarm();
        await h.queue.alarm();
        expect(h.rooms.resolve).toHaveBeenCalledTimes(1);
        await expect
          .poll(() => b.frames)
          .toContainEqual({ v: 1, type: "queueError", code: "matchExpired" });
        expect(h.entries()[0]?.[1]).toMatchObject({
          state: closed ? "returning" : "waiting",
          joinedAt: original,
        });
        if (closed) {
          expect(await h.state.storage.getAlarm()).toBe(h.now + 30_000);
          h.advance(30_000);
          const late = await h.peer();
          await late.join("a");
          expect(h.entries()[0]?.[1].joinedAt).toBe(h.now);
        } else {
          await expect
            .poll(() => a.frames)
            .toContainEqual({
              v: 1,
              type: "queueStatus",
              state: "waiting",
              joinedAt: original,
              notice: "opponentNoShow",
            });
        }
        expect(await h.state.storage.getAlarm()).toBeNull();
      }),
  );
  it("rolls back a capacity failure, preserves both waits and retries after ten seconds", () =>
    exercise(async (h) => {
      vi.spyOn(h.rooms, "reserve").mockResolvedValueOnce({
        ok: false,
        code: "capacityFull",
      });
      const a = await h.peer();
      await a.join("a");
      const b = await h.peer();
      await b.join("b");
      expect(h.pairs()).toEqual([]);
      expect(h.entries().map(([, e]) => e.state)).toEqual([
        "waiting",
        "waiting",
      ]);
      expect(await h.state.storage.getAlarm()).toBe(h.now + 10_000);
      h.advance(10_000);
      await h.queue.alarm();
      expect(h.pairs()[0]?.[1].stage).toBe("announced");
    }));
  it.each(["reserve", "init"] as const)(
    "resumes a lost %s response with one reservation and room",
    (method) =>
      exercise(async (h) => {
        const call = h.rooms[method].bind(h.rooms);
        // Simulate a successful commit at the other DO followed by a lost reply.
        if (method === "reserve") {
          const reserve = call as QueueRooms["reserve"];
          vi.spyOn(h.rooms, "reserve").mockImplementationOnce(
            async (...args) => {
              await reserve(...args);
              throw new Error("lost");
            },
          );
        } else {
          const init = call as QueueRooms["init"];
          vi.spyOn(h.rooms, "init").mockImplementationOnce(async (...args) => {
            await init(...args);
            throw new Error("lost");
          });
        }
        const a = await h.peer();
        await a.join("a");
        const b = await h.peer();
        await b.join("b");
        const before = h.pairs()[0]![1];
        expect(before.stage).toBe(
          method === "reserve" ? "reserving" : "initializing",
        );
        h.restart();
        h.advance(15_000);
        await h.queue.alarm();
        expect(h.pairs()).toHaveLength(1);
        expect(h.pairs()[0]?.[1]).toMatchObject({
          stage: "announced",
          pairId: before.pairId,
          roomCode: before.roomCode,
        });
      }),
  );
  it("stops at five code collisions and returns both entries", () =>
    exercise(async (h) => {
      vi.spyOn(h.rooms, "init").mockResolvedValue("collision");
      const a = await h.peer();
      await a.join("a");
      const b = await h.peer();
      await b.join("b");
      expect(h.rooms.init).toHaveBeenCalledTimes(5);
      expect(h.pairs()).toEqual([]);
      expect(h.entries().map(([, e]) => e.state)).toEqual([
        "waiting",
        "waiting",
      ]);
    }));
  it("retries resolution every five seconds and expires it after two minutes", () =>
    exercise(async (h) => {
      const a = await h.peer();
      await a.join("a");
      const b = await h.peer();
      await b.join("b");
      vi.spyOn(h.rooms, "resolve").mockRejectedValue(new Error("lost"));
      await a.send({ type: "cancelQueue" });
      for (let i = 0; i < 24; i++) {
        expect(await h.state.storage.getAlarm()).toBe(h.now + 5_000);
        h.advance(5000);
        await h.queue.alarm();
      }
      expect(h.entries()).toEqual([]);
      expect(h.pairs()).toEqual([]);
      await expect
        .poll(() => a.frames)
        .toContainEqual({ v: 1, type: "queueError", code: "handoffFailed" });
    }));

  it("caps new entries at 200 while admitting a takeover and refuses the 401st socket", () =>
    exercise(async (h) => {
      const first = await h.peer();
      await first.join("a");
      const original = h.entries()[0]![1];
      for (let i = 1; i < 200; i++) {
        const userId = "return_" + i;
        h.state.storage.kv.put("entry:" + userId, {
          ...original,
          userId,
          state: "returning",
          returnUntil: h.now + 30_000,
        });
      }
      const full = await h.peer();
      await full.join("b");
      await expect
        .poll(() => full.frames)
        .toContainEqual({ v: 1, type: "queueError", code: "queueFull" });
      const takeover = await h.peer();
      await takeover.join("a");
      expect(h.entries().find(([key]) => key === "entry:a")?.[1].epoch).toBe(2);
      const keep: WebSocket[] = [];
      for (let i = h.state.getWebSockets().length; i < 400; i++) {
        const pair = new WebSocketPair();
        h.state.acceptWebSocket(pair[1]);
        pair[1].serializeAttachment({ acceptedAt: h.now, frameTimes: [] });
        pair[0].accept();
        keep.push(pair[0]);
      }
      expect((await h.queue.fetch(h.request())).status).toBe(503);
      for (const ws of keep) ws.close();
    }));
  it("honors a takeover and cancellation while init is in flight", () =>
    exercise(async (h) => {
      let resume!: () => void, started!: () => void;
      const gate = new Promise<void>((resolve) => {
        resume = resolve;
      });
      const initializing = new Promise<void>((resolve) => {
        started = resolve;
      });
      const init = h.rooms.init.bind(h.rooms);
      vi.spyOn(h.rooms, "init").mockImplementationOnce(async (...args) => {
        const result = await init(...args);
        started();
        await gate;
        return result;
      });
      const a = await h.peer();
      await a.join("a");
      const b = await h.peer();
      const pending = b.join("b");
      await initializing;
      const current = await h.peer();
      await current.join("a");
      await a.send({ type: "cancelQueue" });
      expect(h.entries().map(([, e]) => e.state)).toEqual([
        "handoff",
        "handoff",
      ]);
      await current.send({ type: "cancelQueue" });
      resume();
      await pending;
      expect(h.pairs()).toEqual([]);
      expect(h.entries().map(([id]) => id)).toEqual(["entry:b"]);
      expect(b.frames.some((f) => f.type === "matched")).toBe(false);
      expect(await h.state.storage.getAlarm()).toBeNull();
    }));
  it("drops socketless waiters on restart and revives a return before its exact deadline", () =>
    exercise(async (h) => {
      const a = await h.peer();
      await a.join("a");
      const original = h.now;
      h.advance(1_000);
      const b = await h.peer();
      await b.join("b");
      await h.queue.webSocketClose(a.ws);
      vi.spyOn(h.rooms, "resolve").mockResolvedValue({
        outcome: "cancelled",
        joined: { A: true, B: false },
      });
      await b.send({ type: "cancelQueue" });
      h.advance(29_999);
      h.restart();
      const again = await h.peer();
      await again.join("a");
      expect(h.entries()[0]?.[1]).toMatchObject({
        joinedAt: original,
        state: "waiting",
      });
      again.ws.serializeAttachment(null);
      h.restart();
      await h.queue.alarm();
      expect(h.entries()).toEqual([]);
      expect(await h.state.storage.getAlarm()).toBeNull();
    }));
  it("counts each durable transition once, including duplicate wait buckets and reports", () =>
    exercise(async (h) => {
      await applyD1Migrations(bindings.DB, bindings.TEST_MIGRATIONS);
      h.settings.ANALYTICS_ENABLED = "true";
      const a = await h.peer();
      await a.join("a");
      const again = await h.peer();
      await again.join("a");
      const b = await h.peer();
      await b.join("b");
      const pairId = h.pairs()[0]![1].pairId;
      for (const event of [
        "seatsJoined",
        "seatsJoined",
        "started",
        "started",
        "completed",
        "completed",
      ]) {
        h.restart();
        await h.queue.fetch(
          internalPost("/internal/queue/room-report", { pairId, event }),
        );
      }
      const c = await h.peer();
      await c.join("c");
      const d = await h.peer();
      await d.join("d");
      await Promise.all([
        c.send({ type: "cancelQueue" }),
        d.send({ type: "cancelQueue" }),
      ]);
      await h.queue.alarm();
      const counts = async () =>
        Object.fromEntries(
          (
            await bindings.DB.prepare(
              "SELECT event,count FROM event_daily WHERE event GLOB 'queue_*'",
            ).all<{ event: string; count: number }>()
          ).results.map((r) => [r.event, r.count]),
        );
      await expect.poll(counts).toEqual({
        queue_joined: 4,
        queue_paired: 2,
        queue_wait_lt10s: 4,
        queue_started: 1,
        queue_completed: 1,
        queue_no_show: 1,
      });
    }));
});

async function openPeer<T>(
  path: string,
  schema: { parse: (data: unknown) => T },
) {
  const { webSocket } = await SELF.fetch("https://test" + path, {
    headers: { Origin: "http://127.0.0.1:4173", Upgrade: "websocket" },
  });
  if (!webSocket) throw new Error("missing upgrade");
  webSocket.accept();
  const frames: T[] = [];
  webSocket.addEventListener("message", (event) =>
    frames.push(schema.parse(JSON.parse(String(event.data)))),
  );
  return { webSocket, frames };
}

it("authenticates the signed queue ticket and cancels the same entry after actual eviction", async () => {
  const namespace = bindings.MATCH_QUEUE;
  const queue = namespace.get(namespace.idFromName("global"));
  const { webSocket, frames } = await openPeer(
    "/queue/ws",
    queueServerMessageSchema,
  );
  try {
    const now = Date.now();
    const claims = {
      iss: "shaxda-web",
      aud: "shaxda-rooms",
      action: "queue",
      userId: "fixture-owner",
      usernameSnapshot: "player_a",
      avatarMode: "initial",
      imageUrl: null,
      jti: crypto.randomUUID(),
      rating: 1512.25,
      rd: 125.5,
    } as const;
    const ticket = await mintIdentityTicket(
      claims,
      bindings.ONLINE_IDENTITY_SECRET,
      now,
    );
    expect(
      await verifyQueueIdentity(
        ticket,
        {
          ONLINE_IDENTITY_SECRET: "rotated-fixture",
          ONLINE_IDENTITY_SECRET_PREVIOUS: bindings.ONLINE_IDENTITY_SECRET,
        },
        now,
      ),
    ).toMatchObject({ ok: true, payload: { rating: 1512.25, rd: 125.5 } });
    webSocket.send(
      JSON.stringify({
        v: 1,
        type: "joinQueue",
        identityTicket: ticket,
        disclosureV: RATED_DISCLOSURE_V,
      }),
    );
    await expect
      .poll(() => frames.at(-1))
      .toMatchObject({ type: "queueStatus", state: "waiting" });
    await evictDurableObject(queue);
    webSocket.send('{"v":1,"type":"ping"}');
    await expect.poll(() => frames.at(-1)).toMatchObject({ type: "pong" });
    webSocket.send(JSON.stringify({ v: 1, type: "cancelQueue" }));
    await expect
      .poll(() => frames.at(-1))
      .toMatchObject({ type: "queueStatus", state: "cancelled" });
    await runInDurableObject(queue, async (_instance, { storage }) => {
      expect([...storage.kv.list({ prefix: "entry:" })]).toEqual([]);
      expect(await storage.getAlarm()).toBeNull();
    });
  } finally {
    if (webSocket.readyState === WebSocket.OPEN) webSocket.close();
  }
});

it("hands two signed entrants to the same rated room and receives its settlement report", async () => {
  const sockets: WebSocket[] = [];
  const connect = async (userId: string) => {
    const identity = {
      iss: "shaxda-web",
      aud: "shaxda-rooms",
      userId,
      usernameSnapshot: userId,
      avatarMode: "initial",
      imageUrl: null,
    } as const;
    const queue = await openPeer("/queue/ws", queueServerMessageSchema);
    sockets.push(queue.webSocket);
    const ticket = await mintIdentityTicket(
      {
        ...identity,
        action: "queue",
        rating: 1500,
        rd: 350,
        jti: crypto.randomUUID(),
      },
      bindings.ONLINE_IDENTITY_SECRET,
      Date.now(),
    );
    queue.webSocket.send(
      JSON.stringify(
        queueClientMessageSchema.parse({
          v: 1,
          type: "joinQueue",
          identityTicket: ticket,
          disclosureV: RATED_DISCLOSURE_V,
        }),
      ),
    );
    return {
      queue,
      async enter(roomCode: string) {
        const room = await openPeer(
          "/rooms/" + roomCode + "/ws",
          serverMessageSchema,
        );
        sockets.push(room.webSocket);
        const join = await mintIdentityTicket(
          { ...identity, action: "join", roomCode, jti: crypto.randomUUID() },
          bindings.ONLINE_IDENTITY_SECRET,
          Date.now(),
        );
        room.webSocket.send(
          JSON.stringify(
            joinRoomClientMessageSchema.parse({
              v: 1,
              type: "joinRoom",
              guestId: crypto.randomUUID(),
              roomCode,
              identityTicket: join,
            }),
          ),
        );
        await expect
          .poll(() => room.frames.some((f) => f.type === "joined"))
          .toBe(true);
        return room.frames;
      },
    };
  };
  try {
    const [a, b] = await Promise.all([
      connect("player_a"),
      connect("player_b"),
    ]);
    for (const player of [a, b])
      await expect
        .poll(() => player.queue.frames.some((f) => f.type === "matched"))
        .toBe(true);
    const match = a.queue.frames.find((f) => f.type === "matched")!;
    expect(b.queue.frames).toContainEqual(match);
    const rooms = await Promise.all([
      a.enter(match.roomCode),
      b.enter(match.roomCode),
    ]);
    expect(
      new Set(
        rooms.map((frames) => frames.find((f) => f.type === "joined")!.slot),
      ),
    ).toEqual(new Set(["A", "B"]));
    for (const player of [a, b])
      await expect
        .poll(() => player.queue.frames.at(-1))
        .toMatchObject({ type: "queueStatus", state: "settled" });
    for (const frames of rooms)
      await expect
        .poll(() => frames)
        .toContainEqual(
          expect.objectContaining({
            type: "matchStatus",
            mode: "quick",
            ratedRequest: true,
            consent: { A: true, B: true },
          }),
        );
  } finally {
    for (const ws of sockets) if (ws.readyState === WebSocket.OPEN) ws.close();
  }
});

it("leaves announced handoffs available to the room when entry is switched off", () =>
  exercise(async (h) => {
    const a = await h.peer();
    await a.join("a");
    const b = await h.peer();
    await b.join("b");
    const pairId = h.pairs()[0]![1].pairId;
    h.settings.RATED_PLAY_ENABLED = "false";
    h.settings.QUICK_MATCH_ENABLED = "false";
    const late = await h.peer();
    await late.join("c");
    await expect
      .poll(() => late.frames)
      .toContainEqual({ v: 1, type: "queueError", code: "queueDisabled" });
    expect(h.pairs()[0]?.[1].stage).toBe("announced");
    await h.queue.fetch(
      internalPost("/internal/queue/room-report", {
        pairId,
        event: "seatsJoined",
      }),
    );
    expect(h.pairs()[0]?.[1].stage).toBe("settled");
    expect(h.entries()).toEqual([]);
    expect(await h.state.storage.getAlarm()).toBeNull();
  }));
