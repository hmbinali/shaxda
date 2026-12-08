import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { BottomInset } from "@/features/BottomInset";
import {
  Alert,
  AppState,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { messages } from "@shaxda/i18n";
import { moderation } from "@shaxda/i18n/moderation";
import {
  getActingPlayer,
  type GameAction,
  type GameState,
  type PlayerId,
} from "@shaxda/game-engine";
import { RATED_DISCLOSURE_V } from "@shaxda/shared/rated-play";
import { buildGameStatus, resolveSeating } from "@shaxda/shared/game-view";
import { useBoardSelection } from "@/board";
import { useEquippedSkin } from "@/features/collection/equippedSkin";
import { BoardWithTrays } from "@/features/local/BoardWithTrays";
import { quickMatchClient } from "@/features/quickmatch/runtime";
import type { RoomInvite } from "@/net/invite";
import { RoomSocket, type RoomCommand } from "@/net/roomSocket";
import { saveBlock, useBlocks } from "@/features/moderation/blocks";
import {
  choosePlayerAction,
  confirmBlock,
  reportPlayer,
} from "@/features/moderation/actions";
import { Action, errorText, styles } from "./controls";
import { InviteActions } from "./InviteActions";
import { Player } from "./Player";
import { Result } from "./Result";
import { roomMode } from "./mode";
import { emptyRoom, receive, type RoomState } from "./roomState";

const { onlineGame: copy, ratedPlay: rated, localGame: local } = messages.so;
export function Room({
  invite,
  onLeave,
}: {
  invite: RoomInvite;
  onLeave: () => void;
}) {
  const [room, dispatch] = useReducer(receive, emptyRoom);
  const socket = useRef<RoomSocket | null>(null);
  const creatorConsent = useRef(invite.creatorRequestedRated);
  const actionInFlight = useRef(false);
  useEffect(() => {
    const client = new RoomSocket(invite, {
      status: (value) => {
        actionInFlight.current = false;
        dispatch({ type: "connection", value });
      },
      message: (frame) => {
        if (frame.type === "joined")
          quickMatchClient.roomJoined(frame.roomCode);
        if (
          frame.type === "matchStatus" &&
          frame.mode === "quick" &&
          frame.connections.A &&
          frame.connections.B
        )
          quickMatchClient.roomReady(frame.roomCode);
        if (frame.type === "state" || frame.type === "error")
          actionInFlight.current = false;
        dispatch(frame);
      },
      error: (code) => {
        if (code === "quickCancelled")
          quickMatchClient.roomCancelled(invite.roomCode);
        dispatch({ type: "failure", code });
      },
    });
    socket.current = client;
    if (AppState.currentState !== "background") client.open();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "background") client.suspend();
      if (state === "active") client.open();
    });
    return () => {
      subscription.remove();
      client.close();
      socket.current = null;
    };
  }, [invite]);
  const number = room.rematch?.matchNumber;
  const send = useCallback(
    (command: RoomCommand) => {
      if (!number) return false;
      return socket.current?.send(command, number) ?? false;
    },
    [number],
  );
  const answer = useCallback(
    (accept: boolean) =>
      send({ type: "rateConsent", accept, disclosureV: RATED_DISCLOSURE_V }),
    [send],
  );
  const mode = roomMode(room);
  const mine = room.seat;
  const opponent = mine === "A" ? "B" : "A";
  const mineConsent = mine && room.status?.consent?.[mine];
  useEffect(() => {
    if (
      creatorConsent.current &&
      mode.voting &&
      mineConsent === null &&
      number === 1
    ) {
      if (answer(true)) creatorConsent.current = false;
    }
  }, [answer, mode.voting, mineConsent, number]);
  const game = room.state;
  const presence = room.presence;
  const showBoard = mine && game && presence?.started;
  const over = game?.phase === "gameOver";
  const active =
    room.connection === "connected" && !!presence?.started && !!number;
  const [first, setFirst] = useState<{
    action: GameAction;
    state: GameState;
  } | null>(null);
  function play(action: GameAction) {
    if (active && !actionInFlight.current)
      actionInFlight.current = send({ type: "gameAction", action });
  }
  function propose(action: GameAction) {
    if (mode.warn && game) setFirst({ action, state: game });
    else play(action);
  }
  const confirmFriendly =
    !!first && active && first.state === game && mode.warn;
  const [confirmResign, setConfirmResign] = useState<GameState | null>(null);
  function rematch(vote: "accept" | "decline", asRated = false) {
    send({
      type: "rematch",
      vote,
      ...(asRated ? { rated: true, disclosureV: RATED_DISCLOSURE_V } : {}),
    });
  }
  const myVote = mine && room.rematch?.votes[mine];
  const theirVote = room.rematch?.votes[opponent];
  // UGC safety §5.2: a blocked opponent is hidden, never rematched, and a
  // blocked account taking the other seat before play makes us leave.
  const blocks = useBlocks(true);
  const [blockedHere, setBlockedHere] = useState(false);
  const other = (mine && presence?.players[opponent]) || null;
  const otherAccount =
    other?.kind === "account" ? (other.username ?? null) : null;
  const hidden =
    blockedHere || (!!otherAccount && blocks.names.has(otherAccount));
  const left = useRef(false);
  const leave = useCallback(() => {
    if (left.current) return;
    left.current = true;
    onLeave();
  }, [onLeave]);
  useEffect(() => {
    if (hidden && !blockedHere && !presence?.started) {
      Alert.alert(moderation.blockedJoined);
      leave();
    }
  }, [hidden, blockedHere, presence?.started, leave]);
  useEffect(() => {
    if (hidden && over && theirVote === "accept" && myVote !== "decline")
      send({ type: "rematch", vote: "decline" });
  }, [hidden, over, theirVote, myVote, send]);
  async function openPlayerActions() {
    if (!other) return;
    const choice = await choosePlayerAction();
    if (choice === "report") {
      const name = otherAccount ?? other.displayName ?? null;
      await reportPlayer({
        name: name ?? copy.opponentLabel,
        roomCode: invite.roomCode,
        context: "room",
        target: otherAccount
          ? { kind: "account", username: otherAccount }
          : name
            ? { kind: "guest", displayName: name, roomCode: invite.roomCode }
            : null,
      });
    }
    if (choice === "block" && (await confirmBlock())) {
      if (otherAccount && blocks.available)
        if ((await saveBlock(otherAccount, true)) === "limit")
          Alert.alert(moderation.blockLimit);
      setBlockedHere(true);
      if (over) send({ type: "rematch", vote: "decline" });
      leave();
    }
  }
  function rematchNotice() {
    if (myVote === "accept") return copy.rematch.notices.requested;
    if (theirVote === "accept")
      return room.rematch?.ratedVotes?.[opponent]
        ? rated.rematch.opponentOfferedRated
        : copy.rematch.notices.opponentRequested;
    if (myVote === "decline") return copy.rematch.notices.declinedByMe;
    if (theirVote === "decline") return copy.rematch.notices.declinedByOpponent;
    return null;
  }
  const notice = rematchNotice();
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={styles.page}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      {mine && !presence?.started && room.connection === "connected" && (
        <InviteActions code={invite.roomCode} />
      )}
      {over && <Result key={number} room={room} />}
      <View style={styles.card}>
        <Text style={styles.label}>
          {copy.connectionLabel} · {copy.connection[room.connection]}
        </Text>
        {room.connection === "error" && (
          <Action
            label={copy.identity.retry}
            onPress={() => socket.current?.open()}
          />
        )}
        {!!room.error && (
          <Text accessibilityRole="alert" style={styles.error}>
            {errorText(room.error)}
          </Text>
        )}
        {room.connection === "reconnecting" && (
          <Text style={styles.body}>{copy.notices.reconnecting}</Text>
        )}
        {mine && !showBoard && (
          <>
            <Player
              label={copy.youLabel}
              player={presence?.players[mine] ?? null}
            />
            <Player
              key={number}
              label={copy.opponentLabel}
              player={presence?.players[opponent] ?? null}
              opponent={number !== undefined}
              hidden={hidden}
            />
          </>
        )}
        {other && !hidden && (
          <Action
            label={moderation.playerActions}
            onPress={() => void openPlayerActions()}
          />
        )}
        {mine && !presence?.started && (
          <Text style={styles.body}>{copy.waiting}</Text>
        )}
        {mode.label && !over && <Text style={styles.label}>{mode.label}</Text>}
        {mode.voting && (
          <>
            <Text style={styles.body}>{rated.disclosure.rated}</Text>
            <View style={styles.row}>
              <Action
                label={rated.consent.accept}
                selected={mineConsent === true}
                onPress={() => answer(true)}
              />
              <Action
                label={rated.consent.decline}
                selected={mineConsent === false}
                onPress={() => answer(false)}
              />
            </View>
          </>
        )}
        {active &&
          !over &&
          room.status &&
          !room.status.connections[opponent] && (
            <Text style={styles.body}>{copy.notices.opponentDisconnected}</Text>
          )}
        {active && mine && room.status?.idleSlot === mine && (
          <Text style={styles.body}>{copy.notices.idleNudge}</Text>
        )}
        {active && !over && mine && room.status?.claimableBy === mine && (
          <>
            <Text style={styles.body}>{copy.notices.claimAvailable}</Text>
            <Action
              label={copy.claimWin}
              onPress={() => send({ type: "claimWin" })}
            />
          </>
        )}
      </View>
      {showBoard && (
        <>
          {!over && (
            <Text style={styles.label}>
              {local.phases[game.phase]} ·{" "}
              {getActingPlayer(game) === mine
                ? local.tabletop.states.acting
                : local.tabletop.states.opponentActing}
            </Text>
          )}
          <RoomBoard
            state={game}
            mine={mine}
            players={presence.players}
            matchNumber={number}
            hiddenSeat={hidden ? opponent : null}
            enabled={
              active &&
              !over &&
              !confirmFriendly &&
              getActingPlayer(game) === mine
            }
            onAction={propose}
            lastAction={room.lastAction}
          />
          {confirmFriendly && (
            <View style={styles.card}>
              <Text style={styles.body}>{rated.firstMove.body}</Text>
              <Action
                label={rated.firstMove.wait}
                onPress={() => setFirst(null)}
              />
              <Action
                label={rated.consent.decline}
                onPress={() => {
                  if (mode.voting) answer(false);
                  play(first.action);
                  setFirst(null);
                }}
              />
            </View>
          )}
          {over && (
            <>
              {active && !hidden && (
                <View style={styles.card}>
                  {notice && <Text style={styles.body}>{notice}</Text>}
                  {(mode.quick || (mode.accounts && mode.requested)) &&
                    !room.disabled &&
                    !room.outdated && (
                      <>
                        <Text style={styles.body}>
                          {rated.disclosure.rated}
                        </Text>
                        <Action
                          label={rated.rematch.rated}
                          onPress={() => rematch("accept", true)}
                        />
                      </>
                    )}
                  {!mode.quick && (
                    <Action
                      label={
                        mode.accounts && mode.requested
                          ? rated.rematch.friendly
                          : copy.rematch.request
                      }
                      onPress={() => rematch("accept")}
                    />
                  )}
                  {(myVote === "accept" || theirVote === "accept") && (
                    <Action
                      label={copy.rematch.decline}
                      onPress={() => rematch("decline")}
                    />
                  )}
                </View>
              )}
            </>
          )}
          {active &&
            !over &&
            (confirmResign === game ? (
              <View style={styles.card}>
                <Text style={styles.body}>{local.prompts.resign}</Text>
                <Action
                  label={local.tabletop.cancel}
                  onPress={() => setConfirmResign(null)}
                />
                <Action
                  label={local.tabletop.confirm}
                  onPress={() => {
                    play({ type: "resign", player: mine });
                    setConfirmResign(null);
                  }}
                />
              </View>
            ) : (
              <Action
                label={local.controls.resign}
                onPress={() => setConfirmResign(game)}
              />
            ))}
        </>
      )}
      {presence?.started && room.connection === "connected" && (
        <InviteActions code={invite.roomCode} />
      )}
      <Action label={local.controls.leaveRoom} onPress={leave} />
      <BottomInset />
    </ScrollView>
  );
}

function RoomBoard({
  state,
  mine,
  players,
  matchNumber,
  hiddenSeat,
  enabled,
  onAction,
  lastAction,
}: {
  state: GameState;
  mine: PlayerId;
  players: NonNullable<RoomState["presence"]>["players"];
  matchNumber?: number;
  hiddenSeat: PlayerId | null;
  enabled: boolean;
  onAction: (action: GameAction) => void;
  lastAction: typeof emptyRoom.lastAction;
}) {
  const equipped = useEquippedSkin();
  const selection = useBoardSelection(state, { enabled, onAction });
  const { top, bottom } = resolveSeating({ orientation: "solo", viewer: mine });
  const { width, height } = useWindowDimensions();
  const size = Math.min(width - 32, height * 0.6, 580);
  const { players: counts } = buildGameStatus(state);
  function rail(seat: PlayerId) {
    return (
      <Player
        key={`${seat}-${matchNumber}`}
        label={seat === mine ? copy.youLabel : copy.opponentLabel}
        player={players[seat]}
        opponent={seat !== mine && matchNumber !== undefined}
        hidden={seat === hiddenSeat}
        rail={{ state, seat, counts: counts[seat] }}
      />
    );
  }
  return (
    <View style={{ width: size, alignSelf: "center" }}>
      {rail(top)}
      <BoardWithTrays
        skin={equipped}
        state={state}
        size={size}
        perspective={bottom}
        interactive={enabled}
        lastAction={lastAction}
        {...selection}
      />
      {rail(bottom)}
    </View>
  );
}
