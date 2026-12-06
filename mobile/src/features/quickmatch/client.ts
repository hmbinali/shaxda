import {
  queueClientMessageSchema,
  queueServerMessageReadSchema,
  MAX_QUEUE_FRAME_BYTES,
  type QueueClientMessage,
  type QueueServerMessage,
} from "@shaxda/shared/queue";
import { RATED_DISCLOSURE_V } from "@shaxda/shared/rated-play";
import { QueueFailure } from "./transport";

type Frame<T extends QueueServerMessage["type"]> = Extract<
  QueueServerMessage,
  { type: T }
>;
type Waiting = Extract<Frame<"queueStatus">, { state: "waiting" }>;
export type SearchState =
  | {
      state:
        | "idle"
        | "connecting"
        | "reconnecting"
        | "handoff"
        | "cancelled"
        | "settled";
    }
  | Waiting
  | { state: "matched"; roomCode: string; pairId: string }
  | { state: "error"; code: string };

// The room and search screens share this connection until the pair settles.
export class QueueClient {
  private value: SearchState = { state: "idle" };
  private listeners = new Set<() => void>();
  private socket?: WebSocket;
  private ticket?: () => Promise<string>;
  private generation = 0;
  private heartbeat?: ReturnType<typeof setInterval>;
  private retry?: ReturnType<typeof setTimeout>;
  private failures = 0;
  private assignment?: Frame<"matched">;
  private confirmed = false;
  private cancelling = false;
  private admitted = false;

  constructor(private readonly open: () => WebSocket) {}
  snapshot = () => this.value;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };
  private publish(value: SearchState) {
    this.value = value;
    this.listeners.forEach((listener) => listener());
  }
  start(ticket: () => Promise<string>) {
    if (this.ticket) return;
    this.ticket = ticket;
    this.publish({ state: "connecting" });
    void this.connect();
  }
  private async connect() {
    const issue = this.ticket;
    if (!issue) return;
    const generation = ++this.generation;
    try {
      const identityTicket = await issue();
      if (generation !== this.generation) return;
      const ws = this.open();
      this.socket = ws;
      ws.onopen = () => {
        if (this.socket !== ws) return;
        this.send({
          v: 1,
          type: "joinQueue",
          identityTicket,
          disclosureV: RATED_DISCLOSURE_V,
        });
        if (this.socket === ws)
          this.heartbeat = setInterval(
            () => this.send({ v: 1, type: "ping" }),
            30000,
          );
      };
      ws.onmessage = ({ data }) => {
        if (ws !== this.socket) return;
        try {
          if (
            typeof data !== "string" ||
            data.length > MAX_QUEUE_FRAME_BYTES ||
            new TextEncoder().encode(data).length > MAX_QUEUE_FRAME_BYTES
          )
            throw Error();
          this.receive(queueServerMessageReadSchema.parse(JSON.parse(data)));
        } catch {
          this.finish({ state: "error", code: "invalidMessage" });
        }
      };
      ws.onclose = () => {
        if (ws === this.socket) this.disconnected();
      };
      ws.onerror = () => {
        if (ws === this.socket) this.disconnected();
      };
    } catch (error) {
      if (generation !== this.generation) return;
      if (error instanceof QueueFailure || this.value.state !== "reconnecting")
        this.finish({
          state: "error",
          code:
            error instanceof QueueFailure ? error.code : "identityUnavailable",
        });
      else this.disconnected();
    }
  }
  private send(frame: QueueClientMessage) {
    try {
      this.socket?.send(JSON.stringify(queueClientMessageSchema.parse(frame)));
    } catch {
      this.disconnected();
    }
  }
  private receive(frame: QueueServerMessage) {
    // A cancel cannot overtake the asynchronous verification of joinQueue.
    if (frame.type === "matched" || frame.type === "queueStatus") {
      const firstReply = !this.admitted;
      this.admitted = true;
      if (
        this.cancelling &&
        (firstReply ||
          (frame.type === "queueStatus" &&
            frame.state === "waiting" &&
            frame.notice))
      ) {
        this.send({ v: 1, type: "cancelQueue" });
      }
    }
    switch (frame.type) {
      case "pong":
        return;
      case "queueError":
        return this.finish({ state: "error", code: frame.code });
      case "matched":
        if (frame.pairId !== this.assignment?.pairId) this.confirmed = false;
        this.assignment = frame;
        if (this.cancelling) return;
        this.publish({
          state: "matched",
          roomCode: frame.roomCode,
          pairId: frame.pairId,
        });
        return;
      case "queueStatus":
        if (frame.state === "cancelled" || frame.state === "settled")
          return this.finish({ state: frame.state });
        if (frame.state === "waiting") {
          this.assignment = undefined;
          this.confirmed = false;
          this.publish(frame);
        } else this.publish({ state: "handoff" });
    }
  }

  roomJoined(roomCode: string) {
    if (this.assignment?.roomCode === roomCode) {
      this.confirmed = true;
      if (!this.socket) {
        clearTimeout(this.retry);
        this.retry = undefined;
        this.generation++;
      }
    }
  }
  roomReady(roomCode: string) {
    // A room status with both seats connected is authoritative, even if the
    // queue connection closed before its settled frame arrived.
    if (this.assignment?.roomCode === roomCode)
      this.finish({ state: "settled" });
  }
  roomCancelled(roomCode: string) {
    if (this.assignment?.roomCode !== roomCode) return;
    this.confirmed = false;
    if (!this.socket && !this.retry) this.disconnected();
  }
  cancel() {
    if (!this.ticket || this.cancelling) return;
    this.cancelling = true;
    if (this.socket?.readyState === 1) {
      if (this.admitted) this.send({ v: 1, type: "cancelQueue" });
    } else if (!this.assignment) this.finish({ state: "cancelled" });
    else if (!this.socket && !this.retry) {
      this.confirmed = false;
      this.disconnected();
    }
  }
  leave() {
    if (
      this.ticket &&
      this.admitted &&
      this.socket?.readyState === 1 &&
      !this.cancelling
    )
      this.send({ v: 1, type: "cancelQueue" });
    this.finish({ state: "idle" });
  }
  private detachSocket() {
    this.admitted = false;
    clearInterval(this.heartbeat);
    const ws = this.socket;
    this.socket = undefined;
    if (ws && ws.readyState < 2) ws.close();
  }
  private disconnected() {
    this.detachSocket();
    if (!this.ticket || this.retry || this.confirmed) return;
    if (this.cancelling && !this.assignment)
      return this.finish({ state: "cancelled" });
    this.publish({ state: "reconnecting" });
    const delay = Math.min(1000 * 2 ** this.failures++, 15000);
    this.retry = setTimeout(() => {
      this.retry = undefined;
      void this.connect();
    }, delay);
  }
  private finish(value: SearchState) {
    this.generation++;
    this.ticket = undefined;
    this.assignment = undefined;
    this.confirmed = false;
    this.cancelling = false;
    this.failures = 0;
    clearTimeout(this.retry);
    this.retry = undefined;
    this.detachSocket();
    this.publish(value);
  }
}
