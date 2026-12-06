import type { PlayerId } from "@shaxda/game-engine";
import {
  clientMessageSchema,
  protocolVersion,
  roomCodeSchema,
  serverMessageSchema,
  type ClientMessage,
  type ServerMessage,
} from "@shaxda/shared";
import { requestTicket } from "./identity";
import { ApiError } from "./web";
import type { RoomInvite } from "./invite";
import { gameWsOrigin } from "./origins";

export type Connection =
  "connecting" | "connected" | "reconnecting" | "closed" | "replaced" | "error";
type Commands = Extract<
  ClientMessage,
  { type: "gameAction" | "claimWin" | "rateConsent" | "rematch" }
>;
type WithoutEnvelope<T> = T extends Commands
  ? Omit<T, "v" | "roomCode" | "matchNumber">
  : never;
export type RoomCommand = WithoutEnvelope<Commands>;

// Retry across the disconnect grace period while the app is in the foreground.
const retryDelays = [1000, 2000, 4000, 8000, 10000, 10000, 10000];

export class RoomSocket {
  private socket?: WebSocket;
  private retry?: ReturnType<typeof setTimeout>;
  private attempts = 0;
  private slot?: PlayerId;
  private ready = false;
  private stopped = false;

  constructor(
    private invite: RoomInvite,
    private events: {
      status: (value: Connection) => void;
      message: (value: ServerMessage) => void;
      error: (code: string) => void;
    },
  ) {}

  open() {
    if (this.stopped || this.socket) return;
    this.cancelTimer();
    const { roomCode, seat, guestId } = this.invite;
    this.events.status(
      this.slot || this.attempts ? "reconnecting" : "connecting",
    );
    let socket: WebSocket;
    try {
      socket = new WebSocket(
        gameWsOrigin() + "/rooms/" + roomCodeSchema.parse(roomCode) + "/ws",
      );
    } catch {
      this.retryLater();
      return;
    }
    this.socket = socket;
    let joined = false;
    socket.onopen = async () => {
      try {
        const identityTicket =
          seat.kind === "account"
            ? await requestTicket(this.slot ? "reconnect" : "join", roomCode)
            : undefined;
        if (this.socket !== socket) return;
        const frame = clientMessageSchema.parse({
          v: protocolVersion,
          type: "joinRoom",
          roomCode,
          guestId,
          identityTicket,
          displayName: seat.kind === "guest" ? seat.displayName : undefined,
        });
        socket.send(JSON.stringify(frame));
      } catch (error) {
        if (this.socket !== socket) return;
        if (
          error instanceof TypeError ||
          (error instanceof ApiError && error.status >= 500)
        ) {
          this.disconnect();
          this.retryLater();
        } else {
          this.fail(
            error instanceof Error ? error.message : "identityUnavailable",
          );
        }
      }
    };
    socket.onmessage = ({ data }) => {
      if (this.socket !== socket) return;
      let frame: ServerMessage;
      try {
        frame = serverMessageSchema.parse(JSON.parse(data));
      } catch {
        this.fail("invalidMessage");
        return;
      }
      if ("roomCode" in frame && frame.roomCode !== roomCode) {
        this.fail("roomMismatch");
        return;
      }
      if (
        frame.type === "error" &&
        (!joined ||
          frame.code === "roomNotFound" ||
          frame.code === "notJoined" ||
          frame.code === "quickCancelled")
      ) {
        this.fail(frame.code);
        return;
      }
      if (frame.type === "joined") {
        if (frame.guestId !== guestId) {
          this.fail("invalidMessage");
          return;
        }
        if (this.slot && this.slot !== frame.slot) {
          this.fail("roomMismatch");
          return;
        }
        this.slot = frame.slot;
        joined = true;
      }
      if (!joined) return;
      this.events.message(frame);
      if (frame.type === "state" && !this.ready) {
        this.ready = true;
        this.attempts = 0;
        this.events.status("connected");
      }
    };
    // React Native reports native handshake failures in the close event.
    socket.onclose = ({ code, reason }) => {
      if (this.socket !== socket) return;
      this.socket = undefined;
      this.ready = false;
      if (code === 4001) {
        this.stopped = true;
        this.events.status("replaced");
      } else if (code === 4000 && reason === "quickCancelled") {
        this.fail("quickCancelled");
      } else if (reason === "Room expired." || /\b404\b/.test(reason ?? ""))
        this.fail("roomNotFound");
      else if (code === 4003) this.fail(reason || "identityInvalid");
      else this.retryLater();
    };
  }

  send(command: RoomCommand, matchNumber: number) {
    if (!this.ready || this.socket?.readyState !== WebSocket.OPEN) return false;
    const message = clientMessageSchema.parse({
      ...command,
      v: protocolVersion,
      roomCode: this.invite.roomCode,
      matchNumber,
    });
    try {
      this.socket.send(JSON.stringify(message));
      return true;
    } catch {
      this.disconnect();
      this.retryLater();
      return false;
    }
  }

  suspend() {
    if (this.stopped) return;
    this.disconnect();
    this.events.status("reconnecting");
  }

  close() {
    this.stopped = true;
    this.disconnect();
  }

  private retryLater() {
    const delay = retryDelays[this.attempts];
    if (delay === undefined) {
      this.events.status("error");
      return;
    }
    this.events.status("reconnecting");
    this.attempts += 1;
    this.retry = setTimeout(() => this.open(), delay);
  }

  private fail(code: string) {
    this.close();
    this.events.error(code);
    this.events.status("closed");
  }

  private cancelTimer() {
    clearTimeout(this.retry);
    this.retry = undefined;
  }

  private disconnect() {
    this.cancelTimer();
    const socket = this.socket;
    this.socket = undefined;
    this.ready = false;
    socket?.close();
  }
}
