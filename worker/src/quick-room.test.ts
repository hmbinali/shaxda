import {
  applyD1Migrations,
  env,
  reset,
  runInDurableObject,
  type D1Migration,
} from "cloudflare:test";
import {
  decodeCompactReplay,
  deserialize,
  getActingPlayer,
  type SerializedGameState,
} from "@shaxda/game-engine";
import { serverMessageSchema, type ServerMessage } from "@shaxda/shared";
import { sampleMatchPayloads } from "@shaxda/shared/match-fixtures";
import {
  mintIdentityTicket,
  verifyIdentityTicket,
} from "@shaxda/shared/identity";
import { RATED_DISCLOSURE_V } from "@shaxda/shared/rated-play";
import { afterEach, expect, it, vi } from "vitest";
import { QueueRooms } from "./queue-rooms";
import { internalPost } from "./queue-protocol";
import { MatchRoom } from "./match-room";

const envs = env as {
  MATCH_ROOM: DurableObjectNamespace;
  MATCH_COORDINATOR: DurableObjectNamespace;
  DB: D1Database;
  TEST_MIGRATIONS: D1Migration[];
  ONLINE_IDENTITY_SECRET: string;
};
const rooms = new QueueRooms(envs),
  code = "ABCDEFGH",
  id = "AAAAAAAAAAAAAAAAAAAAAA",
  otherId = "BBBBBBBBBBBBBBBBBBBBBQ";
const seat = (userId: string) => ({
  userId,
  username: "player_" + userId,
  avatarMode: "initial" as const,
  imageUrl: null,
  disclosureV: RATED_DISCLOSURE_V,
});
const owners = { A: seat("a"), B: seat("b") };
const stub = () => envs.MATCH_ROOM.get(envs.MATCH_ROOM.idFromName(code));
afterEach(async () => {
  vi.restoreAllMocks();
  await reset();
});
async function init() {
  expect(await rooms.reserve(code, id)).toEqual({ ok: true });
  expect(await rooms.init(code, id, owners)).toBe("ready");
}
async function roomState() {
  return runInDurableObject(stub(), (_room, ctx) =>
    ctx.storage.get<{
      gameState: SerializedGameState;
      turnStartedAt: number | null;
      quick: { connected: Record<"A" | "B", boolean> };
    }>("room"),
  );
}
async function openPeer(userId?: string) {
  const response = await stub().fetch("https://test/rooms/" + code + "/ws", {
    headers: { Upgrade: "websocket" },
  });
  const client = response.webSocket!;
  client.accept();
  const frames: ServerMessage[] = [];
  client.addEventListener("message", (ev) => {
    frames.push(serverMessageSchema.parse(JSON.parse(String(ev.data))));
  });
  const joinTicket =
    userId &&
    (await mintIdentityTicket(
      {
        iss: "shaxda-web",
        aud: "shaxda-rooms",
        action: "join",
        roomCode: code,
        userId,
        usernameSnapshot: "player_" + userId,
        avatarMode: "initial",
        imageUrl: null,
        jti: crypto.randomUUID(),
      },
      envs.ONLINE_IDENTITY_SECRET,
      Date.now(),
    ));
  const device = "device-" + crypto.randomUUID();
  async function send(body: Record<string, unknown>) {
    const before = frames.length;
    await runInDurableObject(stub(), async (room, ctx) => {
      const socket = ctx
        .getWebSockets()
        .find((ws) => ws.deserializeAttachment()?.guestId === device);
      if (!socket) throw new Error("missing test socket");
      await (room as MatchRoom).webSocketMessage(
        socket,
        JSON.stringify({ v: 1, roomCode: code, ...body }),
      );
    });
    await expect.poll(() => frames.length).toBeGreaterThan(before);
  }
  const joinFrame = JSON.stringify({
    v: 1,
    type: "joinRoom",
    roomCode: code,
    guestId: device,
    identityTicket: joinTicket,
  });
  return { client, frames, send, joinFrame };
}
async function peer(userId?: string) {
  const { client, frames, send, joinFrame } = await openPeer(userId);
  client.send(joinFrame);
  await expect
    .poll(() =>
      frames.some((frame) => frame.type === "joined" || frame.type === "error"),
    )
    .toBe(true);
  return { client, frames, send };
}
it("fences init and resolve and rejects third parties", async () => {
  await init();
  await expect(rooms.init(code, id, owners)).resolves.toBe("ready");
  await expect(rooms.init(code, otherId, owners)).resolves.toBe("collision");
  await expect(rooms.resolve(code, otherId)).resolves.toEqual({
    outcome: "gone",
  });
  for (const userId of [undefined, "c"]) {
    const intruder = await peer(userId);
    expect(intruder.frames).toContainEqual(
      expect.objectContaining({ type: "error", code: "roomFull" }),
    );
    intruder.client.close();
  }
  const b = await peer("b");
  expect(b.frames).toContainEqual(
    expect.objectContaining({ type: "joined", slot: "B" }),
  );
  expect(b.frames).toContainEqual(
    expect.objectContaining({
      type: "matchStatus",
      mode: "quick",
      consent: { A: true, B: true },
    }),
  );
  expect(await roomState()).toMatchObject({
    turnStartedAt: null,
    quick: { connected: { A: false, B: true } },
  });
  await b.send({ type: "gameAction", action: { type: "resign", player: "B" } });
  await b.send({ type: "claimWin" });
  expect(b.frames).toContainEqual(
    expect.objectContaining({ type: "error", code: "waitingForOpponent" }),
  );
  expect(b.frames).toContainEqual(
    expect.objectContaining({ type: "error", code: "notClaimable" }),
  );
  await expect(rooms.resolve(code, id)).resolves.toEqual({
    outcome: "cancelled",
    joined: { A: false, B: true },
  });
  await expect
    .poll(() => b.frames)
    .toContainEqual(
      expect.objectContaining({ type: "error", code: "quickCancelled" }),
    );
  await expect(roomState()).resolves.toBeUndefined();
  await expect(rooms.resolve(code, id)).resolves.toEqual({ outcome: "gone" });
  await expect(rooms.reserve(code, otherId)).resolves.toEqual({ ok: true });
});
it.each([false, true])(
  "adjudicates only games where play began; played=%s",
  async (played) => {
    await applyD1Migrations(envs.DB, envs.TEST_MIGRATIONS);
    await init();
    const a = await peer("a"),
      b = await peer("b");
    expect(await rooms.resolve(code, id)).toEqual({ outcome: "settled" });
    await a.send({
      type: "rateConsent",
      matchNumber: 1,
      accept: false,
      disclosureV: RATED_DISCLOSURE_V,
    });
    expect(a.frames).toContainEqual(
      expect.objectContaining({ type: "error", code: "consentClosed" }),
    );
    if (played) {
      const state = await roomState();
      const starter = getActingPlayer(deserialize(state!.gameState));
      const second = starter === "A" ? "B" : "A";
      const peers = { A: a, B: b };
      await peers[starter].send({
        type: "gameAction",
        action: { type: "place", player: starter, point: "O1" },
      });
      await peers[second].send({
        type: "gameAction",
        action: { type: "place", player: second, point: "O2" },
      });
    }
    await a.send({
      type: "gameAction",
      action: { type: "resign", player: "A" },
    });
    const rows = await envs.DB.prepare(
      "SELECT mode,rated,consent_policy_v,action_count FROM match WHERE room_code=?",
    )
      .bind(code)
      .all();
    expect(rows.results).toEqual(
      played
        ? [
            {
              mode: "quick",
              rated: 1,
              consent_policy_v: RATED_DISCLOSURE_V,
              action_count: 3,
            },
          ]
        : [],
    );
    await a.send({ type: "rematch", vote: "accept", rated: false });
    expect(a.frames).toContainEqual(
      expect.objectContaining({ type: "error", code: "ratedOnlyRematch" }),
    );
    a.client.close();
    b.client.close();
  },
);
it("rejects malformed internal bodies and duplicate owners", async () => {
  const result = await stub().fetch(
    internalPost("/internal/rooms/init", {
      roomCode: code,
      quick: { pairId: id, seats: { A: owners.A, B: owners.A } },
    }),
  );
  expect(result.status).toBe(400);
  expect(
    (
      await stub().fetch(
        internalPost("/internal/rooms/quick-resolve", { pairId: "bad" }),
      )
    ).status,
  ).toBe(400);
});

it("saves an idle claim when the opponent owes a capture (QM5)", async () => {
  await applyD1Migrations(envs.DB, envs.TEST_MIGRATIONS);
  await init();
  const players = { A: await peer("a"), B: await peer("b") };
  const replay = decodeCompactReplay(JSON.parse(sampleMatchPayloads.M3.replay));
  if (!replay.ok) throw new Error("invalid M3 fixture");
  const starter = deserialize((await roomState())!.gameState).startingPlayer;
  for (const move of replay.actions.slice(0, -1)) {
    const player =
      starter === "A" ? move.player : move.player === "A" ? "B" : "A";
    await players[player].send({
      type: "gameAction",
      action: { ...move, player },
    });
  }
  const pending = deserialize((await roomState())!.gameState);
  expect(pending.phase).toBe("capture");
  const winner = getActingPlayer(pending) === "A" ? "B" : "A";
  const now = Date.now();
  vi.spyOn(Date, "now").mockReturnValue(now + 180_000);
  await players[winner].send({ type: "claimWin" });
  const row = await envs.DB.prepare(
    "SELECT mode,rated,winner_seat,end_reason,online_end_reason FROM match WHERE room_code=?",
  )
    .bind(code)
    .first();
  expect(row).toEqual({
    mode: "quick",
    rated: 1,
    winner_seat: winner,
    end_reason: "resignation",
    online_end_reason: "idle",
  });
  players.A.client.close();
  players.B.client.close();
});

it.each([0, 1] as const)(
  "draws the first starting seat from room entropy, bit %s",
  async (bit) => {
    const random = crypto.getRandomValues.bind(crypto);
    vi.spyOn(crypto, "getRandomValues").mockImplementation((array) => {
      if (array instanceof Uint8Array && array.length === 1) {
        array[0] = bit;
        return array;
      }
      return random(array);
    });
    await init();
    expect(deserialize((await roomState())!.gameState).startingPlayer).toBe(
      bit === 0 ? "A" : "B",
    );
  },
);

it("settles when the second seat is verifying its join as the no-show resolver arrives", async () => {
  await init();
  const a = await peer("a");
  const b = await openPeer("b");
  try {
    const outcome = await runInDurableObject(stub(), async (_instance, ctx) => {
      const socket = ctx
        .getWebSockets()
        .find((ws) => !ws.deserializeAttachment()?.slot);
      if (!socket) throw new Error("missing second seat socket");

      // Keep both latches in this room event. Only the resolver goes through
      // the DO stub, so it has to pass the runtime's actual input gate.
      let entered!: () => void;
      let release!: () => void;
      const verifying = new Promise<void>((done) => {
        entered = done;
      });
      const released = new Promise<void>((done) => {
        release = done;
      });
      const room = new MatchRoom(ctx, envs, async (...args) => {
        entered();
        await released;
        // Let workerd deliver the submitted fetch while this verifier is still
        // pending. The latches establish the order independently of elapsed time.
        await scheduler.wait(0);
        return verifyIdentityTicket(...args);
      });
      const joining = room.webSocketMessage(socket, b.joinFrame);
      await Promise.race([
        verifying,
        joining.then(() => {
          throw new Error("join returned before ticket verification");
        }),
      ]);
      const resolving = rooms.resolve(code, id);
      release();
      const [result] = await Promise.all([resolving, joining]);
      return result;
    });
    expect(outcome).toEqual({ outcome: "settled" });
    await expect
      .poll(() => b.frames)
      .toContainEqual(expect.objectContaining({ type: "joined", slot: "B" }));
    expect(await roomState()).toMatchObject({
      quick: { connected: { A: true, B: true } },
    });
  } finally {
    a.client.close();
    b.client.close();
  }
});
