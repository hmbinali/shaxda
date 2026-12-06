import {
  MAX_QUEUE_FRAME_BYTES,
  queueClientMessageSchema,
  queueServerMessageSchema,
  type QueueServerMessage,
} from "@shaxda/shared/queue";
import { IDENTITY_TICKET_SKEW_MS } from "@shaxda/shared/identity";
import { RATED_DISCLOSURE_V } from "@shaxda/shared/rated-play";
import type { OnlineCounterName } from "@shaxda/shared/analytics/events";
import { generateRoomCode } from "./room-code";
import { nextWindowAt, selectPair, waitCounter } from "./queue-policy";
import {
  roomReportSchema,
  type QuickSeat,
  type RoomReport,
} from "./queue-protocol";
import { verifyQueueIdentity, type QueueIdentityEnv } from "./queue-identity";
import { QueueRooms, type QueueRoomEnv } from "./queue-rooms";
import { countQueueTransition } from "./queue-counters";
import type { OnlineCounterEnv } from "./online-counters";

interface QueueEnv extends QueueRoomEnv, QueueIdentityEnv, OnlineCounterEnv {
  QUICK_MATCH_ENABLED?: string;
  RATED_PLAY_ENABLED?: string;
}
interface Entry extends QuickSeat {
  joinedAt: number;
  epoch: number;
  rating: number;
  rd: number;
  state: "waiting" | "handoff" | "returning";
  pairId?: string;
  returnUntil?: number;
  withdrawn?: boolean;
  returnNotice?: Notice;
}
type LivePair = {
  pairId: string;
  roomCode: string;
  seats: { A: string; B: string };
  stage:
    "reserving" | "initializing" | "retryingCode" | "cleaning" | "announced";
  attempts: number;
  setupDeadline: number;
  noShowDeadline?: number;
  retryAt?: number;
  mayHaveRoom?: boolean;
  resolveSince?: number;
  resolveAttempts: number;
};
type FinishedPair = { stage: "settled" | "started"; expiresAt: number };
type Pair = LivePair | FinishedPair;
interface Attachment {
  acceptedAt: number;
  userId?: string;
  epoch?: number;
  frameTimes: number[];
}
type Notice = "opponentNoShow" | "handoffFailed";
const seats = ["A", "B"] as const;
const setupMs = 15_000;
const noShowMs = 45_000;
const retryMs = 5_000;

function nextPairDeadline(pair: LivePair): number {
  return pair.retryAt ?? pair.noShowDeadline ?? pair.setupDeadline;
}

function attachment(ws: WebSocket): Attachment | null {
  return ws.deserializeAttachment() as Attachment | null;
}
function send(ws: WebSocket | undefined, frame: QueueServerMessage) {
  if (ws?.readyState === WebSocket.OPEN)
    ws.send(JSON.stringify(queueServerMessageSchema.parse(frame)));
}
function error(ws: WebSocket | undefined, code: string) {
  if (ws?.readyState !== WebSocket.OPEN) return;
  send(ws, { v: 1, type: "queueError", code });
  ws.serializeAttachment(null);
  ws.close(4000, code);
}
function finish(ws: WebSocket | undefined, state: "settled" | "cancelled") {
  if (ws?.readyState !== WebSocket.OPEN) return;
  send(ws, { v: 1, type: "queueStatus", state });
  ws.serializeAttachment(null);
  ws.close(1000, state);
}
function randomPairId(): string {
  return btoa(
    String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16))),
  )
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
}
function parseFrame(message: string | ArrayBuffer) {
  if (typeof message === "string" && message.length > MAX_QUEUE_FRAME_BYTES)
    return;
  const bytes =
    typeof message === "string"
      ? new TextEncoder().encode(message)
      : new Uint8Array(message);
  if (bytes.byteLength > MAX_QUEUE_FRAME_BYTES) return;
  try {
    return queueClientMessageSchema.safeParse(
      JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)),
    ).data;
  } catch {
    return;
  }
}

export class MatchmakingQueue implements DurableObject {
  private readonly kv: SyncKvStorage;
  private readonly busy = new Set<string>();
  constructor(
    private readonly ctx: DurableObjectState,
    private readonly env: QueueEnv,
    private readonly clock: () => number = Date.now,
    private readonly verify = verifyQueueIdentity,
    private readonly rooms: Pick<
      QueueRooms,
      "reserve" | "release" | "init" | "resolve"
    > = new QueueRooms(env),
  ) {
    this.kv = ctx.storage.kv;
    ctx.setWebSocketAutoResponse(
      new WebSocketRequestResponsePair(
        JSON.stringify(queueClientMessageSchema.parse({ v: 1, type: "ping" })),
        JSON.stringify(queueServerMessageSchema.parse({ v: 1, type: "pong" })),
      ),
    );
  }

  async fetch(request: Request): Promise<Response> {
    const path = new URL(request.url).pathname;
    if (request.method === "POST" && path === "/internal/queue/room-report") {
      const report = roomReportSchema.safeParse(
        await request.json().catch(() => null),
      );
      if (!report.success) return new Response(null, { status: 400 });
      this.report(report.data);
      await this.reconcileQueue();
      return new Response(null, { status: 204 });
    }
    if (request.method !== "GET" || path !== "/queue/ws")
      return new Response(null, { status: 404 });
    if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket")
      return new Response(null, { status: 426 });
    this.prune();
    if (this.ctx.getWebSockets().length >= 400)
      return new Response(null, { status: 503 });
    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({
      acceptedAt: this.clock(),
      frameTimes: [],
    } satisfies Attachment);
    await this.reconcileQueue();
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(
    ws: WebSocket,
    message: string | ArrayBuffer,
  ): Promise<void> {
    this.prune();
    const now = this.clock();
    const owner = attachment(ws);
    if (ws.readyState !== WebSocket.OPEN || !owner) return;
    owner.frameTimes = owner.frameTimes.filter((t) => now - t < 10_000);
    owner.frameTimes.push(now);
    ws.serializeAttachment(owner);
    const frame = parseFrame(message);
    if (owner.frameTimes.length > 10) error(ws, "rateLimited");
    else if (!frame || (!owner.userId && frame.type !== "joinQueue"))
      error(ws, "invalidMessage");
    else if (frame.type === "joinQueue") {
      if (owner.userId) error(ws, "invalidMessage");
      else await this.join(ws, frame.identityTicket, frame.disclosureV);
    } else if (frame.type === "cancelQueue") this.cancel(ws, owner);
    else send(ws, { v: 1, type: "pong" });
    await this.reconcileQueue();
  }

  async webSocketClose(ws: WebSocket) {
    const owner = attachment(ws);
    ws.serializeAttachment(null);
    const entry = owner?.userId ? this.entry(owner.userId) : undefined;
    if (entry?.state === "waiting" && entry.epoch === owner?.epoch)
      this.kv.delete("entry:" + entry.userId);
    await this.reconcileQueue();
  }

  async webSocketError(ws: WebSocket) {
    if (ws.readyState === WebSocket.OPEN) ws.close(1011);
    await this.webSocketClose(ws);
  }

  async alarm() {
    await this.reconcileQueue();
  }

  private enabled() {
    return (
      this.env.QUICK_MATCH_ENABLED === "true" &&
      this.env.RATED_PLAY_ENABLED === "true"
    );
  }

  private entry(id: string) {
    return this.kv.get<Entry>("entry:" + id);
  }

  private pair(id: string) {
    return this.kv.get<Pair>("pair:" + id);
  }

  private savePair(pair: LivePair) {
    this.kv.put("pair:" + pair.pairId, pair);
  }

  private socket(entry: Entry) {
    return this.ctx.getWebSockets().find((ws) => {
      const owner = attachment(ws);
      return (
        ws.readyState === WebSocket.OPEN &&
        owner?.userId === entry.userId &&
        owner.epoch === entry.epoch
      );
    });
  }

  private count(...names: OnlineCounterName[]) {
    this.ctx.waitUntil(countQueueTransition(this.env, names, this.clock()));
  }

  private async join(ws: WebSocket, ticket: string, disclosureV: number) {
    if (!this.enabled()) return error(ws, "queueDisabled");
    const verified = await this.verify(ticket, this.env, this.clock());
    this.prune();
    if (!verified.ok) return error(ws, verified.code);
    const now = this.clock();
    const owner = attachment(ws);
    if (ws.readyState !== WebSocket.OPEN || !owner || owner.userId)
      return error(ws, "invalidMessage");
    const claims = verified.payload;
    if (this.kv.get("jti:" + claims.jti) !== undefined)
      return error(ws, "identityReplayed");
    this.kv.put("jti:" + claims.jti, claims.exp);
    if (disclosureV !== RATED_DISCLOSURE_V)
      return error(ws, "disclosureOutdated");
    const times = (
      this.kv.get<number[]>("joins:" + claims.userId) ?? []
    ).filter((t) => now - t < 60_000);
    if (times.length >= 10) return error(ws, "rateLimited");
    const old = this.entry(claims.userId);
    if (
      !old &&
      [...this.kv.list({ prefix: "entry:", limit: 200 })].length >= 200
    )
      return error(ws, "queueFull");
    const previous = old && this.socket(old);
    const entry: Entry = {
      ...old,
      userId: claims.userId,
      username: claims.usernameSnapshot,
      avatarMode: claims.avatarMode,
      imageUrl: claims.imageUrl,
      disclosureV,
      rating: claims.rating,
      rd: claims.rd,
      joinedAt: old?.joinedAt ?? now,
      epoch: (old?.epoch ?? 0) + 1,
      state: old?.state === "handoff" ? "handoff" : "waiting",
      returnUntil: undefined,
      returnNotice: undefined,
    };
    this.ctx.storage.transactionSync(() => {
      this.kv.put("entry:" + claims.userId, entry);
      this.kv.put("joins:" + claims.userId, [...times, now]);
    });
    ws.serializeAttachment({
      ...owner,
      userId: claims.userId,
      epoch: entry.epoch,
    });
    if (previous) error(previous, "replaced");
    const pair = entry.pairId && this.pair(entry.pairId);
    if (pair && pair.stage === "announced")
      send(ws, {
        v: 1,
        type: "matched",
        roomCode: pair.roomCode,
        pairId: pair.pairId,
      });
    else if (entry.state === "handoff")
      send(ws, { v: 1, type: "queueStatus", state: "handoff" });
    else
      send(ws, {
        v: 1,
        type: "queueStatus",
        state: "waiting",
        joinedAt: entry.joinedAt,
        notice: old?.returnNotice,
      });
    if (!old) this.count("queue_joined");
  }

  private cancel(ws: WebSocket, owner: Attachment) {
    const entry = owner.userId && this.entry(owner.userId);
    if (!entry || entry.epoch !== owner.epoch) return;
    if (entry.state !== "handoff" || !entry.pairId) {
      this.kv.delete("entry:" + entry.userId);
      finish(ws, "cancelled");
      return;
    }
    const pair = this.pair(entry.pairId);
    if (!pair || !("seats" in pair)) return;
    if (pair.stage !== "announced") {
      this.kv.put("entry:" + entry.userId, { ...entry, withdrawn: true });
      // An in-flight init must finish before its room can be cancelled.
      pair.stage = "cleaning";
    }
    pair.retryAt = this.clock();
    this.savePair(pair);
  }

  private prune() {
    const now = this.clock();
    const live = new Map<string, number>();
    for (const ws of this.ctx.getWebSockets()) {
      if (ws.readyState !== WebSocket.OPEN) continue;
      const owner = attachment(ws);
      if (owner?.userId && owner.epoch) live.set(owner.userId, owner.epoch);
      else if (owner && now - owner.acceptedAt >= 10_000)
        error(ws, "invalidMessage");
    }
    for (const [key, entry] of this.kv.list<Entry>({ prefix: "entry:" })) {
      if (entry.state === "handoff") continue;
      const code = !this.enabled()
        ? "queueDisabled"
        : entry.disclosureV !== RATED_DISCLOSURE_V
          ? "disclosureOutdated"
          : undefined;
      if (
        code ||
        (entry.state === "waiting" && live.get(entry.userId) !== entry.epoch) ||
        (entry.returnUntil !== undefined && now >= entry.returnUntil)
      ) {
        this.kv.delete(key);
        if (code) error(this.socket(entry), code);
      }
    }
    for (const [key, exp] of this.kv.list<number>({ prefix: "jti:" }))
      if (now >= exp + IDENTITY_TICKET_SKEW_MS) this.kv.delete(key);
    for (const [key, times] of this.kv.list<number[]>({ prefix: "joins:" }))
      if (now - (times.at(-1) ?? 0) >= 60_000) this.kv.delete(key);
    for (const [key, pair] of this.kv.list<Pair>({ prefix: "pair:" }))
      if ("expiresAt" in pair && now >= pair.expiresAt) this.kv.delete(key);
  }

  private async reconcileQueue(): Promise<void> {
    this.prune();
    const now = this.clock();
    const ready: LivePair[] = [];
    for (const [, pair] of this.kv.list<Pair>({ prefix: "pair:" })) {
      if (
        "seats" in pair &&
        nextPairDeadline(pair) <= now &&
        !this.busy.has(pair.pairId)
      )
        ready.push(pair);
    }
    const blocked = this.kv.get<number>("reserveBlockedUntil") ?? 0;
    if (this.enabled() && now >= blocked) {
      if (blocked) this.kv.delete("reserveBlockedUntil");
      let waiting = [...this.kv.list<Entry>({ prefix: "entry:" })]
        .map(([, entry]) => entry)
        .filter((entry) => entry.state === "waiting");
      let selected;
      while ((selected = selectPair(waiting, now))) {
        const [a, b] = selected;
        const pair: LivePair = {
          pairId: randomPairId(),
          roomCode: generateRoomCode(),
          stage: "reserving",
          seats: { A: a.userId, B: b.userId },
          attempts: 1,
          resolveAttempts: 0,
          setupDeadline: now + setupMs,
        };
        this.ctx.storage.transactionSync(() => {
          this.savePair(pair);
          for (const entry of [a, b])
            this.kv.put("entry:" + entry.userId, {
              ...entry,
              state: "handoff",
              pairId: pair.pairId,
            });
        });
        for (const entry of [a, b])
          send(this.socket(entry), {
            v: 1,
            type: "queueStatus",
            state: "handoff",
          });
        waiting = waiting.filter((entry) => entry !== a && entry !== b);
        ready.push(pair);
      }
    }
    // Fence in memory only while a call is in flight; its durable deadline is the restart path.
    for (const pair of ready) {
      this.busy.add(pair.pairId);
      pair.retryAt = now + (pair.stage === "announced" ? retryMs : setupMs);
      this.savePair(pair);
    }
    await this.scheduleAlarm();
    if (!ready.length) return;
    await Promise.all(
      ready.map(async (pair) => {
        try {
          await this.advanceHandoff(pair.pairId);
        } catch {
          // A lost response is ambiguous. Retry the same durable stage and code.
          // This also leaves a cleanup RPC retryable until the reservation is released.
          const latest = this.pair(pair.pairId);
          if (latest && "seats" in latest) {
            latest.retryAt =
              this.clock() + (latest.stage === "cleaning" ? retryMs : setupMs);
            this.savePair(latest);
          }
          console.warn("queueHandoffRetry", {
            pairId: pair.pairId,
            stage: pair.stage,
          });
        } finally {
          this.busy.delete(pair.pairId);
        }
      }),
    );
    await this.reconcileQueue();
  }

  private async scheduleAlarm() {
    const now = this.clock();
    const deadlines: number[] = [];
    const waits: number[] = [];
    for (const [, entry] of this.kv.list<Entry>({ prefix: "entry:" })) {
      if (entry.state === "waiting") waits.push(entry.joinedAt);
      if (entry.returnUntil !== undefined) deadlines.push(entry.returnUntil);
    }
    for (const [, pair] of this.kv.list<Pair>({ prefix: "pair:" }))
      if ("seats" in pair)
        deadlines.push(
          nextPairDeadline(pair) <= now && this.busy.has(pair.pairId)
            ? now + retryMs
            : nextPairDeadline(pair),
        );
    if (waits.length >= 2) {
      for (const joined of waits) {
        const next = nextWindowAt(joined, now);
        if (next !== undefined) deadlines.push(next);
      }
      const blocked = this.kv.get<number>("reserveBlockedUntil");
      if (blocked && blocked > now) deadlines.push(blocked);
    }
    const next = deadlines.length ? Math.min(...deadlines) : null;
    if (next === null) {
      const previous = this.ctx.storage.getAlarm();
      await this.ctx.storage.deleteAlarm();
      if ((await previous) !== null) console.info("queueAlarm deleted");
    } else await this.ctx.storage.setAlarm(next);
  }

  private report({ pairId, event }: RoomReport) {
    let pair = this.pair(pairId);
    if (!pair) return;
    if ("expiresAt" in pair && this.clock() >= pair.expiresAt) {
      this.kv.delete("pair:" + pairId);
      return;
    }
    if (pair.stage === "announced") {
      this.settle(pair);
      pair = this.pair(pairId);
    }
    if (!pair || !("expiresAt" in pair)) return;
    // A later authenticated room event also proves an earlier report whose delivery failed.
    if (event !== "seatsJoined" && pair.stage === "settled") {
      this.kv.put("pair:" + pairId, { ...pair, stage: "started" });
      this.count("queue_started");
    }
    if (event === "completed") {
      this.kv.delete("pair:" + pairId);
      this.count("queue_completed");
    }
  }

  private settle(pair: LivePair) {
    const entries = seats.map((s) => this.entry(pair.seats[s]));
    this.ctx.storage.transactionSync(() => {
      this.kv.put("pair:" + pair.pairId, {
        stage: "settled",
        expiresAt: this.clock() + 86_400_000,
      });
      for (const entry of entries)
        if (entry?.pairId === pair.pairId)
          this.kv.delete("entry:" + entry.userId);
    });
    for (const entry of entries)
      if (entry?.pairId === pair.pairId) finish(this.socket(entry), "settled");
  }

  private endPair(
    pair: LivePair,
    notice: Notice,
    joined: { A: boolean; B: boolean } = { A: true, B: true },
    terminal?: string,
  ) {
    const replies: (() => void)[] = [];
    this.ctx.storage.transactionSync(() => {
      this.kv.delete("pair:" + pair.pairId);
      for (const s of seats) {
        const entry = this.entry(pair.seats[s]);
        if (entry?.pairId !== pair.pairId) continue;
        const ws = this.socket(entry);
        if (terminal || !joined[s] || entry.withdrawn) {
          this.kv.delete("entry:" + entry.userId);
          replies.push(() =>
            entry.withdrawn
              ? finish(ws, "cancelled")
              : error(ws, terminal ?? "matchExpired"),
          );
        } else {
          const state = ws ? "waiting" : "returning";
          this.kv.put("entry:" + entry.userId, {
            ...entry,
            pairId: undefined,
            state,
            returnUntil: ws ? undefined : this.clock() + 30_000,
            returnNotice: ws ? undefined : notice,
          });
          replies.push(() =>
            send(ws, {
              v: 1,
              type: "queueStatus",
              state: "waiting",
              joinedAt: entry.joinedAt,
              notice,
            }),
          );
        }
      }
    });
    for (const reply of replies) reply();
  }

  private async advanceHandoff(id: string) {
    let pair = this.pair(id);
    while (pair && "seats" in pair) {
      const { pairId, roomCode } = pair;
      if (pair.stage === "announced") {
        await this.resolveAnnouncedPair(pair);
        return;
      }
      if (pair.stage === "cleaning") {
        if (pair.mayHaveRoom) await this.rooms.resolve(roomCode, pairId);
        await this.rooms.release(roomCode, pairId);
        this.endPair(pair, "handoffFailed");
        return;
      }
      if (pair.stage === "retryingCode") {
        // Persist this stage before releasing. After a restart the old code must
        // never be initialized without going through reservation again.
        await this.rooms.release(roomCode, pairId);
        pair = this.pair(pairId);
        if (!pair || !("seats" in pair)) return;
        if (pair.stage === "retryingCode") {
          pair.roomCode = generateRoomCode();
          pair.attempts++;
          pair.stage = "reserving";
          delete pair.mayHaveRoom;
          this.savePair(pair);
        }
        continue;
      }
      const a = this.entry(pair.seats.A)!;
      const b = this.entry(pair.seats.B)!;
      if (
        !this.enabled() ||
        [a, b].some((entry) => entry.disclosureV !== RATED_DISCLOSURE_V)
      ) {
        pair.stage = "cleaning";
        this.savePair(pair);
        continue;
      }
      let result: "ready" | "reserved" | "collision" | "failed";
      if (pair.stage === "reserving") {
        const reservation = await this.rooms.reserve(roomCode, pairId);
        result = reservation.ok
          ? "reserved"
          : reservation.code === "roomCodeTaken"
            ? "collision"
            : "failed";
      } else {
        const seat = (entry: Entry): QuickSeat => ({
          userId: entry.userId,
          username: entry.username,
          avatarMode: entry.avatarMode,
          imageUrl: entry.imageUrl,
          disclosureV: entry.disclosureV,
        });
        result = await this.rooms.init(roomCode, pairId, {
          A: seat(a),
          B: seat(b),
        });
      }
      // A cancel or takeover can arrive during either RPC. Read ownership again.
      pair = this.pair(pairId);
      if (!pair || !("seats" in pair)) return;
      if (pair.stage === "cleaning") continue;
      if (result === "ready") {
        pair.stage = "announced";
        const announcedAt = this.clock();
        pair.noShowDeadline = announcedAt + noShowMs;
        delete pair.retryAt;
        this.savePair(pair);
        // The SQLite output gate commits the announcement before frames leave the object.
        for (const id of Object.values(pair.seats)) {
          const entry = this.entry(id);
          if (entry?.pairId === pairId)
            send(this.socket(entry), {
              v: 1,
              type: "matched",
              pairId,
              roomCode,
            });
        }
        this.count(
          "queue_paired",
          waitCounter(announcedAt - a.joinedAt),
          waitCounter(announcedAt - b.joinedAt),
        );
        return;
      }
      if (result === "reserved") {
        pair.stage = "initializing";
        pair.mayHaveRoom = true;
      } else if (result === "collision" && pair.attempts < 5) {
        pair.stage = "retryingCode";
      } else {
        this.kv.put("reserveBlockedUntil", this.clock() + 10_000);
        pair.stage = "cleaning";
      }
      this.savePair(pair);
    }
  }

  private async resolveAnnouncedPair(pair: LivePair) {
    pair.resolveSince ??= this.clock();
    pair.resolveAttempts++;
    this.savePair(pair);
    let result;
    try {
      result = await this.rooms.resolve(pair.roomCode, pair.pairId);
    } catch {
      if (
        this.pair(pair.pairId)?.stage === "announced" &&
        this.clock() - pair.resolveSince >= 120_000
      )
        this.endPair(pair, "handoffFailed", undefined, "handoffFailed");
      return;
    }
    if (this.pair(pair.pairId)?.stage !== "announced") return;
    if (result.outcome === "settled") this.settle(pair);
    else {
      this.endPair(
        pair,
        result.outcome === "gone" ? "handoffFailed" : "opponentNoShow",
        result.outcome === "cancelled" ? result.joined : undefined,
      );
      if (result.outcome === "cancelled") this.count("queue_no_show");
    }
  }
}
