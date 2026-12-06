import { createInitialState, getActingPlayer } from "@shaxda/game-engine";
import { messages } from "@shaxda/i18n";
import type {
  GameAction,
  GameState,
  PlayerId,
  PointId,
} from "@shaxda/game-engine";
import { matchIdSchema } from "@shaxda/shared";
import type {
  MatchSave,
  RematchVote,
  RematchVotes,
  SeatAnswers,
  ServerMessage,
} from "@shaxda/shared";
import {
  mapPointClick,
  type PointInteractionInvalidReason,
} from "@shaxda/board";
import {
  buildGameStatus,
  classifyActionFeedback,
  type GameStatus,
} from "$lib/game/status";
import type { SoundCue } from "$lib/audio/sound";
import { inferOpponentAction } from "@shaxda/shared/infer-action";
import {
  OnlineGameClient,
  type OnlineConnectionStatus,
  type RoomTicketAction,
} from "./onlineGameClient";

export type OnlinePresence = Extract<
  ServerMessage,
  { type: "presence" }
>["players"];
export type OnlineMatchEndReason = Extract<
  ServerMessage,
  { type: "matchEnded" }
>["reason"];
type RatedMatchStatus = Pick<
  Extract<ServerMessage, { type: "matchStatus" }>,
  "mode" | "ratedRequest" | "consent" | "rated"
>;

export interface InvalidFeedback {
  reason: PointInteractionInvalidReason | "actionRejected" | "notYourTurn";
  nonce: number;
}

export interface OnlineGameFeedback {
  cues: readonly SoundCue[];
  nonce: number;
}

export interface ActionFeedback {
  action: GameAction;
  nonce: number;
  formedJare: boolean;
}

export interface OnlineGameControllerOptions {
  client?: OnlineGameClient;
}

export type OnlineRematchStage =
  | "unavailable"
  | "idle"
  | "requested"
  | "opponentRequested"
  | "declinedByMe"
  | "declinedByOpponent"
  | "starting";

export class OnlineGameController {
  hasAuthoritativeState = $state(false);
  #latestSave = $state<MatchSave | null>(null);
  ratedStatus = $state<RatedMatchStatus>({});
  ratedVotes = $state<SeatAnswers>({ A: null, B: null });
  ratedPlayDisabled = $state(false);
  disclosureOutdated = $state(false);
  firstMove = $state<GameAction | null>(null);
  state = $state<GameState>(createInitialState("A"));
  roomCode = $state<string | null>(null);
  mySlot = $state<PlayerId | null>(null);
  presence = $state<OnlinePresence>({ A: null, B: null });
  connectionStatus = $state<OnlineConnectionStatus>("idle");
  connections = $state<Record<PlayerId, boolean>>({ A: false, B: false });
  idleSlot = $state<PlayerId | null>(null);
  claimableBy = $state<PlayerId | null>(null);
  claimReason = $state<OnlineMatchEndReason | null>(null);
  onlineEndReason = $state<OnlineMatchEndReason | null>(null);
  selected = $state<PointId | null>(null);
  invalid = $state<InvalidFeedback | null>(null);
  invalidNonce = $state(0);
  lastAction = $state<ActionFeedback | null>(null);
  feedback = $state<OnlineGameFeedback | null>(null);
  stateSyncNonce = $state(0);
  lastServerError = $state<string | null>(null);
  matchNumber = $state(1);
  save = $derived(
    this.#latestSave?.matchNumber === this.matchNumber
      ? this.#latestSave
      : null,
  );
  savedMatchId = $derived(
    this.save?.status === "saved" &&
      matchIdSchema.safeParse(this.save.matchId).success
      ? this.save.matchId
      : null,
  );
  rematchVotes = $state<RematchVotes>({ A: null, B: null });
  rematchStarting = $state(false);
  status = $derived(buildGameStatus(this.state));
  actingSeat = $derived(
    this.hasAuthoritativeState && this.state.phase !== "gameOver"
      ? getActingPlayer(this.state)
      : null,
  );
  started = $derived(this.presence.A !== null && this.presence.B !== null);
  accountMatch = $derived(
    this.presence.A?.kind === "account" && this.presence.B?.kind === "account",
  );
  ratedRoom = $derived(
    this.accountMatch && this.ratedStatus.ratedRequest === true,
  );
  canAnswerConsent = $derived.by(
    () =>
      this.boardInteractive &&
      this.ratedRoom &&
      this.ratedStatus.mode === "invite" &&
      this.matchNumber === 1 &&
      this.ratedStatus.rated === null &&
      !this.ratedPlayDisabled &&
      !this.disclosureOutdated,
  );
  consentPending = $derived(
    this.canAnswerConsent &&
      this.ratedStatus.consent !== undefined &&
      Object.values(this.ratedStatus.consent).includes(null) &&
      !Object.values(this.ratedStatus.consent).includes(false),
  );
  matchModeLabel = $derived.by(() => {
    const copy = messages.so.ratedPlay;
    const { mode, ratedRequest, consent, rated } = this.ratedStatus;
    if (!this.started || rated === undefined) return null;
    if (!this.accountMatch)
      return ratedRequest ? copy.lobby.needsAccounts : null;
    if (!ratedRequest) return copy.mode.friendly;
    if (mode === "quick") return copy.lobby.quick;
    if (rated === true || (consent?.A === true && consent.B === true))
      return copy.lobby.agreed;
    if (this.matchNumber > 1) return copy.rematch.startedFriendly;
    if (this.ratedPlayDisabled)
      return messages.so.onlineGame.errors.ratedPlayDisabled;
    if (consent?.A === false || consent?.B === false)
      return copy.lobby.declined;
    return rated === false ? copy.lobby.startedUnagreed : copy.lobby.pending;
  });
  opponentConnected = $derived(
    this.mySlot === null ? null : this.connections[otherSlot(this.mySlot)],
  );
  isIdlePlayer = $derived(
    this.mySlot !== null && this.idleSlot === this.mySlot,
  );
  canClaimWin = $derived(
    this.connectionStatus === "connected" &&
      this.mySlot !== null &&
      this.claimableBy === this.mySlot &&
      this.state.phase !== "gameOver",
  );
  boardInteractive = $derived(
    this.connectionStatus === "connected" &&
      this.started &&
      this.hasAuthoritativeState &&
      this.mySlot !== null &&
      this.state.phase !== "gameOver",
  );
  canInteract = $derived(
    this.boardInteractive && getActingPlayer(this.state) === this.mySlot,
  );
  canRematch = $derived(
    this.connectionStatus === "connected" &&
      this.started &&
      this.mySlot !== null &&
      this.state.phase === "gameOver",
  );
  rematchStage = $derived.by((): OnlineRematchStage => {
    if (
      this.mySlot === null ||
      !this.started ||
      this.state.phase !== "gameOver"
    )
      return "unavailable";
    if (this.rematchStarting) return "starting";

    // A standing request outranks an earlier decline on either side, so asking
    // again after a refusal still reaches the opponent as a live request.
    const mine = this.rematchVotes[this.mySlot];
    const opponent = this.rematchVotes[otherSlot(this.mySlot)];
    if (mine === "accept") return "requested";
    if (opponent === "accept") return "opponentRequested";
    if (mine === "decline") return "declinedByMe";
    if (opponent === "decline") return "declinedByOpponent";
    return "idle";
  });

  readonly #client: OnlineGameClient;
  #invalidNonce = 0;
  #feedbackNonce = 0;
  #actionNonce = 0;
  #pendingAction: GameAction | null = null;
  #creatorConsent = false;

  constructor(options: OnlineGameControllerOptions = {}) {
    this.#client = options.client ?? new OnlineGameClient();
    this.#client.setCallbacks({
      onStatus: (status) => {
        this.connectionStatus = status;
      },
      onMessage: (message) => {
        this.handleMessage(message);
      },
      onError: (error) => {
        this.lastServerError = error.message;
        this.markInvalid("actionRejected");
      },
    });
  }

  async createRoom(
    guestId: string,
    displayName: string,
    turnstileToken?: string,
    identityTicket?: string,
    requestTicket?: (
      action: RoomTicketAction,
      roomCode: string,
    ) => Promise<string | null>,
    ratedRequest = false,
  ): Promise<string> {
    const roomCode = await this.#client.createRoom(
      turnstileToken,
      identityTicket,
      ratedRequest,
    );
    this.joinRoom(roomCode, guestId, displayName, requestTicket);
    this.#creatorConsent = ratedRequest;
    return roomCode;
  }

  joinRoom(
    roomCode: string,
    guestId: string,
    displayName: string,
    requestTicket?: (
      action: RoomTicketAction,
      roomCode: string,
    ) => Promise<string | null>,
  ): void {
    const normalizedRoomCode = roomCode.trim().toUpperCase();
    this.roomCode = normalizedRoomCode;
    this.resetDisplayedRoomState();
    this.#client.connect({
      roomCode: normalizedRoomCode,
      guestId,
      displayName,
      requestTicket,
    });
  }

  clickPoint(point: PointId): void {
    if (!this.boardInteractive) {
      this.markInvalid("actionRejected");
      return;
    }

    if (!this.canInteract) {
      this.markInvalid("notYourTurn");
      return;
    }

    const result = mapPointClick(this.state, this.selected, point);

    if (result.type === "select") {
      this.selected = result.selected;
      this.invalid = null;
      return;
    }

    if (result.type === "deselect") {
      this.selected = null;
      this.invalid = null;
      return;
    }

    if (result.type === "invalid") {
      this.cancelSelection();
      this.markInvalid(result.reason);
      return;
    }

    if (this.consentPending) {
      this.firstMove = result.action;
      return;
    }
    this.sendAction(result.action);
  }

  confirmFirstMove(): void {
    const action = this.firstMove;
    this.firstMove = null;
    if (action === null || !this.canInteract) return;
    if (this.canAnswerConsent) this.answerConsent(false);
    this.sendAction(action);
  }

  answerConsent(accept: boolean): void {
    if (this.canAnswerConsent)
      this.#client.sendRateConsent(this.matchNumber, accept);
  }

  autoConsent(): void {
    if (
      this.#creatorConsent &&
      this.mySlot !== null &&
      this.canAnswerConsent &&
      this.ratedStatus.consent?.[this.mySlot] === null &&
      this.#client.sendRateConsent(this.matchNumber, true)
    ) {
      this.#creatorConsent = false;
    }
  }

  resign(): void {
    if (!this.mySlot || this.state.phase === "gameOver") {
      this.markInvalid("actionRejected");
      return;
    }

    this.sendAction({ type: "resign", player: this.mySlot });
  }

  cancelSelection(): void {
    this.selected = null;
  }

  claimWin(): void {
    if (!this.canClaimWin) {
      this.markInvalid("actionRejected");
      return;
    }

    const sent = this.#client.sendClaimWin(this.roomCode, this.matchNumber);
    if (!sent) {
      this.markInvalid("actionRejected");
    }
  }

  requestRematch(rated = false): void {
    // The opponent's standing request turns this vote into the second half of a
    // mutual agreement, so the server starts the next match straight away.
    this.sendRematchVote(
      "accept",
      this.mySlot !== null &&
        this.rematchVotes[otherSlot(this.mySlot)] === "accept",
      rated,
    );
  }

  declineRematch(): void {
    this.sendRematchVote("decline", false);
  }

  leave(): void {
    this.#client.close();
    this.roomCode = null;
    this.connectionStatus = "idle";
    this.resetDisplayedRoomState();
  }

  private sendRematchVote(
    vote: RematchVote,
    starting: boolean,
    rated = false,
  ): void {
    if (!this.canRematch) {
      this.markInvalid("actionRejected");
      return;
    }

    const sent = this.#client.sendRematchVote(vote, this.matchNumber, rated);
    if (!sent) {
      this.markInvalid("actionRejected");
      return;
    }

    this.rematchStarting = starting;
  }

  private sendAction(action: GameAction): void {
    const sent = this.#client.sendGameAction(action, this.matchNumber);
    if (!sent) {
      this.markInvalid("actionRejected");
      return;
    }

    this.#pendingAction = action;
  }

  private handleMessage(message: ServerMessage): void {
    switch (message.type) {
      case "joined":
        this.mySlot = message.slot;
        return;
      case "presence":
        this.presence = message.players;
        return;
      case "state":
        this.receiveState(message.state);
        return;
      case "matchStatus":
        this.connections = message.connections;
        this.idleSlot = message.idleSlot;
        this.claimableBy = message.claimableBy;
        this.claimReason = message.claimReason;
        this.#latestSave = message.save ?? null;
        this.ratedStatus = {
          mode: message.mode,
          ratedRequest: message.ratedRequest,
          consent: message.consent,
          rated: message.rated,
        };
        if (!this.consentPending) this.firstMove = null;
        this.autoConsent();
        return;
      case "matchEnded":
        this.onlineEndReason = message.reason;
        return;
      case "rematchStatus":
        this.receiveRematchStatus(message.matchNumber, message.votes);
        this.ratedVotes = message.ratedVotes ?? { A: null, B: null };
        return;
      case "error":
        this.#pendingAction = null;
        this.rematchStarting = false;
        if (message.code === "ratedPlayDisabled") this.ratedPlayDisabled = true;
        if (message.code === "disclosureOutdated")
          this.disclosureOutdated = true;
        this.lastServerError = message.code;
        this.markInvalid("actionRejected");
        return;
      case "roomCreated":
      case "echoBroadcast":
      case "pong":
        return;
    }
  }

  private receiveRematchStatus(matchNumber: number, votes: RematchVotes): void {
    if (matchNumber !== this.matchNumber) {
      // The server confirmed a new logical match. Drop everything scoped to the
      // finished game; its replacement board arrives in the state broadcast.
      this.matchNumber = matchNumber;
      // Rejoin can deliver matchStatus before it announces the current match.
      if (this.#latestSave?.matchNumber !== matchNumber)
        this.#latestSave = null;
      this.hasAuthoritativeState = false;
      this.selected = null;
      this.invalid = null;
      this.lastAction = null;
      this.onlineEndReason = null;
      this.lastServerError = null;
      this.#pendingAction = null;
      this.firstMove = null;
    }

    this.rematchVotes = votes;
    this.rematchStarting = false;
  }

  private receiveState(nextState: GameState): void {
    const previousState = this.state;
    const pendingAction = this.#pendingAction;
    const action =
      pendingAction ?? inferOpponentAction(previousState, nextState);
    this.state = nextState;
    this.hasAuthoritativeState = true;
    this.autoConsent();
    this.selected = null;
    this.invalid = null;
    this.lastServerError = null;
    if (nextState.phase !== "gameOver") {
      this.onlineEndReason = null;
    }

    if (action !== null) {
      const cues = classifyActionFeedback(previousState, action, nextState);
      this.lastAction = {
        action,
        nonce: (this.#actionNonce += 1),
        formedJare: cues.includes("jare"),
      };
      this.emitFeedback(cues);
      if (pendingAction !== null) {
        this.#pendingAction = null;
      }
      return;
    }

    this.stateSyncNonce += 1;

    if (previousState.phase !== "gameOver" && nextState.phase === "gameOver") {
      this.emitFeedback(["win"]);
    }
  }

  private markInvalid(reason: InvalidFeedback["reason"]): void {
    this.invalidNonce = this.#invalidNonce += 1;
    this.invalid = { reason, nonce: this.invalidNonce };
    this.emitFeedback(["invalid"]);
  }

  private emitFeedback(cues: readonly SoundCue[]): void {
    this.feedback = { cues, nonce: (this.#feedbackNonce += 1) };
  }

  private resetDisplayedRoomState(): void {
    this.state = createInitialState("A");
    this.hasAuthoritativeState = false;
    this.#latestSave = null;
    this.ratedStatus = {};
    this.ratedVotes = { A: null, B: null };
    this.ratedPlayDisabled = false;
    this.disclosureOutdated = false;
    this.firstMove = null;
    this.#creatorConsent = false;
    this.mySlot = null;
    this.presence = { A: null, B: null };
    this.connections = { A: false, B: false };
    this.idleSlot = null;
    this.claimableBy = null;
    this.claimReason = null;
    this.onlineEndReason = null;
    this.selected = null;
    this.invalid = null;
    this.lastAction = null;
    this.feedback = null;
    this.stateSyncNonce = 0;
    this.lastServerError = null;
    this.matchNumber = 1;
    this.rematchVotes = { A: null, B: null };
    this.rematchStarting = false;
    this.#pendingAction = null;
  }
}

export function createOnlineGameController(
  options?: OnlineGameControllerOptions,
): OnlineGameController {
  return new OnlineGameController(options);
}

export type OnlineGameStatus = GameStatus;

function otherSlot(slot: PlayerId): PlayerId {
  return slot === "A" ? "B" : "A";
}
