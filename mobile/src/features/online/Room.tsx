import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { BottomInset } from "@/features/BottomInset";
import {
  AccessibilityInfo,
  ActivityIndicator,
  Alert,
  AppState,
  Platform,
  ScrollView,
  Text,
  View,
} from "react-native";
import { messages } from "@shaxda/i18n";
import { appGame } from "@shaxda/i18n/app-game";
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
import { GameStage, StageCard } from "@/features/local/GameStage";
import { SeatText, seatScaleCap } from "@/features/local/PlayerRail";
import { LeaveGuard, confirmLeave } from "@/navigation/LeaveGuard";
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
import { theme } from "@/theme";

const { onlineGame: copy, ratedPlay: rated, localGame: local } = messages.so;
export function Room({
  invite,
  onLeave,
  onQuick,
}: {
  invite: RoomInvite;
  onLeave: () => void;
  /** Called once the room turns out to be a quick match, for the header. */
  onQuick?: () => void;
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
  useEffect(() => {
    if (mode.quick) onQuick?.();
  }, [mode.quick, onQuick]);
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
    const name = otherAccount ?? other.displayName ?? null;
    const choice = await choosePlayerAction(name);
    if (choice === "report") {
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
      Alert.alert(appGame.moderation.blocked);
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
  const [menu, setMenu] = useState(false);
  // The match number whose result sheet the player closed.
  const [resultHidden, setResultHidden] = useState<number | null>(null);
  const connected = room.connection === "connected";
  const problems = (
    <>
      {!connected && (
        <Text style={styles.label}>
          {copy.connectionLabel} · {copy.connection[room.connection]}
        </Text>
      )}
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
    </>
  );
  const consentChoice = (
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
  );
  const playerActions = other && !hidden && (
    <Action
      label={moderation.playerActions}
      onPress={() => {
        setMenu(false);
        void openPlayerActions();
      }}
    />
  );

  // Leaving a game in progress drops the connection, and the opponent may
  // then claim the win. A finished game and a waiting room leave freely.
  const inGame = !!showBoard && !over;
  const guard = (
    <LeaveGuard active={inGame} prompt={local.prompts.leave} allow={left} />
  );
  const askToLeave = () => {
    setMenu(false);
    if (inGame) confirmLeave(local.prompts.leave, leave);
    else leave();
  };
  const leaveAction = (
    <Action label={local.controls.leaveRoom} onPress={askToLeave} />
  );

  // Whose turn it is, as the line above the board says it.
  const turn =
    inGame && game
      ? getActingPlayer(game) === mine
        ? local.tabletop.states.acting
        : local.tabletop.states.opponentActing
      : null;
  // Android reads the line's live region. iOS has none, so a screen reader
  // is told when the turn changes hands.
  useEffect(() => {
    if (turn && Platform.OS === "ios")
      AccessibilityInfo.announceForAccessibility(turn);
  }, [turn]);

  if (showBoard) {
    const claimable = active && !over && room.status?.claimableBy === mine;
    const resultShown = over && resultHidden !== (number ?? 0);
    const sheet = resultShown ? (
      <StageCard
        testID="room-result"
        onClose={() => setResultHidden(number ?? 0)}
        closeLabel={appGame.result.hide}
      >
        <ScrollView
          style={styles.sheetScroll}
          contentContainerStyle={styles.gap}
        >
          <Result key={number} room={room} />
          {active && !hidden && (
            <>
              {notice && <Text style={styles.body}>{notice}</Text>}
              {(mode.quick || (mode.accounts && mode.requested)) &&
                !room.disabled &&
                !room.outdated && (
                  <>
                    <Text style={styles.body}>{rated.disclosure.rated}</Text>
                    <Action
                      label={rated.rematch.rated}
                      onPress={() => rematch("accept", true)}
                    />
                  </>
                )}
              {!mode.quick && (
                <Action
                  primary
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
            </>
          )}
          <Action label={local.controls.leaveRoom} onPress={leave} />
        </ScrollView>
      </StageCard>
    ) : !over && active && confirmResign === game ? (
      <StageCard>
        <Text style={styles.body}>{local.prompts.resign}</Text>
        <View style={styles.row}>
          <Action
            label={local.tabletop.cancel}
            onPress={() => setConfirmResign(null)}
          />
          <Action
            primary
            label={local.tabletop.confirm}
            onPress={() => {
              play({ type: "resign", player: mine });
              setConfirmResign(null);
            }}
          />
        </View>
      </StageCard>
    ) : !over && confirmFriendly ? (
      <StageCard>
        <Text style={styles.body}>{rated.firstMove.body}</Text>
        <View style={styles.row}>
          <Action label={rated.firstMove.wait} onPress={() => setFirst(null)} />
          <Action
            label={rated.consent.decline}
            onPress={() => {
              if (mode.voting) answer(false);
              play(first.action);
              setFirst(null);
            }}
          />
        </View>
      </StageCard>
    ) : !over && mode.voting && mineConsent === null ? (
      <StageCard>
        <Text style={styles.body}>{rated.disclosure.rated}</Text>
        {consentChoice}
      </StageCard>
    ) : null;
    return (
      <GameStage
        above={
          <View style={styles.notices}>
            {problems}
            {mode.label && !over && (
              <SeatText style={styles.label}>{mode.label}</SeatText>
            )}
            {active && !over && !room.status?.connections[opponent] && (
              <SeatText style={styles.body}>
                {copy.notices.opponentDisconnected}
              </SeatText>
            )}
            {active && room.status?.idleSlot === mine && (
              <SeatText style={styles.body}>{copy.notices.idleNudge}</SeatText>
            )}
            {claimable && (
              <SeatText style={styles.body}>
                {copy.notices.claimAvailable}
              </SeatText>
            )}
            {turn && (
              <SeatText accessibilityLiveRegion="polite" style={styles.label}>
                {local.phases[game.phase]} · {turn}
              </SeatText>
            )}
          </View>
        }
        top={
          <RoomRail
            seat={opponent}
            mine={mine}
            state={game}
            players={presence.players}
            matchNumber={number}
            hiddenSeat={hidden ? opponent : null}
            onActions={
              other && !hidden ? () => void openPlayerActions() : undefined
            }
          />
        }
        board={(size) => (
          <RoomBoard
            state={game}
            mine={mine}
            size={size}
            enabled={
              active &&
              !over &&
              !confirmFriendly &&
              getActingPlayer(game) === mine
            }
            onAction={propose}
            lastAction={room.lastAction}
          />
        )}
        bottom={
          <RoomRail
            seat={mine}
            mine={mine}
            state={game}
            players={presence.players}
            matchNumber={number}
            hiddenSeat={null}
          />
        }
        controls={
          <>
            {over ? (
              <Action
                primary
                scaleCap={seatScaleCap}
                label={appGame.result.show}
                onPress={() => setResultHidden(null)}
              />
            ) : claimable ? (
              <Action
                primary
                scaleCap={seatScaleCap}
                label={copy.claimWin}
                onPress={() => send({ type: "claimWin" })}
              />
            ) : (
              active &&
              !over && (
                <Action
                  scaleCap={seatScaleCap}
                  label={local.controls.resign}
                  onPress={() => setConfirmResign(game)}
                />
              )
            )}
            <View style={styles.spacer} />
            <Action
              scaleCap={seatScaleCap}
              label={local.tabletop.details}
              expanded={menu}
              onPress={() => setMenu(!menu)}
            />
          </>
        }
        onDismissMenu={() => setMenu(false)}
        menu={
          menu && (
            <StageCard dense testID="room-menu" width={340}>
              {/* As in the waiting room, a working connection needs no
                  line. The code and one row of buttons keep the menu short
                  enough to stay below the player's seat. */}
              {!connected && (
                <Text style={styles.label}>
                  {copy.connectionLabel} · {copy.connection[room.connection]}
                </Text>
              )}
              {connected && (
                <InviteActions
                  compact
                  code={invite.roomCode}
                  extra={leaveAction}
                />
              )}
              {mode.voting && mineConsent !== null && (
                <>
                  <Text style={styles.body}>{rated.disclosure.rated}</Text>
                  {consentChoice}
                </>
              )}
              {!connected && leaveAction}
            </StageCard>
          )
        }
        sheet={sheet}
        guard={guard}
      />
    );
  }

  // The room before the second player arrives.
  const waiting = !!mine && !presence?.started;
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={styles.page}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      {waiting && (
        <View testID="room-waiting" style={styles.waiting}>
          <ActivityIndicator color={theme.colors.textMuted} />
          <Text accessibilityRole="header" style={styles.waitingText}>
            {copy.waiting}
          </Text>
        </View>
      )}
      {waiting && connected && <InviteActions code={invite.roomCode} />}
      <View style={styles.card}>
        {/* The connection is only worth a line when it is not working. */}
        {problems}
        {mine && (
          <>
            <Player
              label={copy.youLabel}
              player={presence?.players[mine] ?? null}
            />
            {/* The waiting line above already says the other seat is empty. */}
            {!(waiting && !presence?.players[opponent]) && (
              <Player
                key={number}
                label={copy.opponentLabel}
                player={presence?.players[opponent] ?? null}
                opponent={number !== undefined}
                hidden={hidden}
              />
            )}
          </>
        )}
        {playerActions}
        {mode.label && <Text style={styles.label}>{mode.label}</Text>}
        {mode.voting && (
          <>
            <Text style={styles.body}>{rated.disclosure.rated}</Text>
            {consentChoice}
          </>
        )}
      </View>
      {presence?.started && connected && (
        <InviteActions code={invite.roomCode} />
      )}
      <Action label={local.controls.leaveRoom} onPress={leave} />
      <BottomInset />
    </ScrollView>
  );
}

function RoomRail({
  seat,
  mine,
  state,
  players,
  matchNumber,
  hiddenSeat,
  onActions,
}: {
  seat: PlayerId;
  mine: PlayerId;
  state: GameState;
  players: NonNullable<RoomState["presence"]>["players"];
  matchNumber?: number;
  hiddenSeat: PlayerId | null;
  onActions?: () => void;
}) {
  const { players: counts } = buildGameStatus(state);
  return (
    <Player
      key={`${seat}-${matchNumber}`}
      label={seat === mine ? copy.youLabel : copy.opponentLabel}
      player={players[seat]}
      opponent={seat !== mine && matchNumber !== undefined}
      hidden={seat === hiddenSeat}
      rail={{ state, seat, counts: counts[seat] }}
      onActions={onActions}
    />
  );
}

function RoomBoard({
  state,
  mine,
  size,
  enabled,
  onAction,
  lastAction,
}: {
  state: GameState;
  mine: PlayerId;
  size: number;
  enabled: boolean;
  onAction: (action: GameAction) => void;
  lastAction: typeof emptyRoom.lastAction;
}) {
  const equipped = useEquippedSkin();
  const selection = useBoardSelection(state, { enabled, onAction });
  const { bottom } = resolveSeating({ orientation: "solo", viewer: mine });
  return (
    <BoardWithTrays
      skin={equipped}
      state={state}
      size={size}
      perspective={bottom}
      viewer={mine}
      interactive={enabled}
      lastAction={lastAction}
      {...selection}
    />
  );
}
