import type { AiLevel } from "@shaxda/ai";
import {
  legalActions,
  type GameAction,
  type PlayerId,
} from "@shaxda/game-engine";
import { messages } from "@shaxda/i18n";
import { useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useBoardSelection } from "@/board";
import { colors, palette } from "@/theme/colors";
import { typography } from "@/theme/typography";
import {
  buildGameStatus,
  instructionKeyFor,
  railStateFor,
  railStateLabelKeyFor,
  resolveSeating,
  type SeatingInput,
} from "@shaxda/shared/game-view";
import type { Position } from "./position";
import { PlayerRail } from "./PlayerRail";
import { BoardWithTrays } from "./BoardWithTrays";

const copy = messages.so.localGame;

interface MatchProps {
  position: Position;
  onAction: (action: GameAction) => void;
  onNewGame: () => void;
  computerLevel?: AiLevel;
}

export default function MatchBoard({
  position,
  onAction,
  onNewGame,
  computerLevel,
}: MatchProps) {
  const { state, lastAction } = position;
  const computer = computerLevel !== undefined;
  const [menu, setMenu] = useState(false);
  const { width, height, fontScale } = useWindowDimensions();
  const status = buildGameStatus(state);
  const enabled =
    state.phase !== "gameOver" && (!computer || status.actingPlayer === "A");
  const resignation =
    menu && enabled
      ? legalActions(state).find(
          (action) =>
            action.type === "resign" && action.player === status.actingPlayer,
        )
      : undefined;
  const selection = useBoardSelection(state, { enabled, onAction });
  const seating: SeatingInput = computer
    ? { orientation: "solo", viewer: "A" }
    : { orientation: "shared" };
  const { top, bottom, rotateTop } = resolveSeating(seating);
  const size = Math.min(width - 32, height * 0.6, 580);

  // TODO(translation-review): Check the order of the phase and stone counts on both rails.
  function rail(player: PlayerId, flipped: boolean) {
    const name = !computer
      ? copy.playerNames[player]
      : player === "A"
        ? messages.so.onlineGame.youLabel
        : `${messages.so.onlineGame.opponentLabel} · ${messages.so.aiLevels[computerLevel]}`;
    const railState = railStateFor(status, player);
    const label = railStateLabelKeyFor(
      railState,
      player,
      computer ? "A" : null,
    );
    const instruction = instructionKeyFor(status, player, seating);
    return (
      <PlayerRail
        state={state}
        player={player}
        flipped={flipped}
        name={name}
        singleLineName={computer && player === "B" && fontScale <= 1.2}
      >
        <Text style={styles.caption}>
          {copy.phases[state.phase]} · {copy.inHandLabel}{" "}
          {state.players[player].inHand} · {copy.capturedLabel}{" "}
          {state.players[player].captured}
        </Text>
        <Text
          accessibilityLiveRegion="polite"
          style={[styles.status, railState === "acting" && styles.acting]}
        >
          {state.phase === "gameOver" && state.winner === null
            ? copy.result.drawLabel
            : instruction
              ? copy.tabletop.instructions[instruction]
              : copy.tabletop.states[label]}
        </Text>
      </PlayerRail>
    );
  }
  function confirmNewGame() {
    const start = () => {
      setMenu(false);
      onNewGame();
    };
    if (state.phase === "gameOver") return start();
    Alert.alert(copy.prompts.newGame, undefined, [
      { text: copy.tabletop.cancel, style: "cancel" },
      { text: copy.tabletop.confirm, onPress: start },
    ]);
  }

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={styles.page}
      contentContainerStyle={styles.content}
    >
      <View style={{ width: size }}>
        {rail(top, rotateTop)}
        <BoardWithTrays
          state={state}
          lastAction={lastAction}
          interactive={enabled}
          perspective={bottom}
          {...selection}
          size={size}
        />
        {rail(bottom, false)}
        {state.endReason && (
          <Text style={styles.body}>
            {copy.result.reasons[state.endReason]}
          </Text>
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: menu }}
          style={styles.control}
          onPress={() => setMenu(!menu)}
        >
          <Text style={styles.body}>{copy.tabletop.details}</Text>
        </Pressable>
        {menu && (
          <View style={styles.menu}>
            <Pressable
              accessibilityRole="button"
              style={styles.control}
              onPress={confirmNewGame}
            >
              <Text style={styles.body}>{copy.controls.newGame}</Text>
            </Pressable>
            {resignation && (
              <Pressable
                accessibilityRole="button"
                style={styles.control}
                onPress={() =>
                  Alert.alert(copy.prompts.resign, undefined, [
                    { text: copy.tabletop.cancel, style: "cancel" },
                    {
                      text: copy.tabletop.confirm,
                      onPress: () => {
                        setMenu(false);
                        onAction(resignation);
                      },
                    },
                  ])
                }
              >
                <Text style={styles.body}>{copy.controls.resign}</Text>
              </Pressable>
            )}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  content: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 16,
  },
  caption: { ...typography.caption, color: colors.textMuted },
  body: { ...typography.body, color: colors.text },
  status: { ...typography.label, color: colors.textMuted },
  acting: { color: palette.clay },
  menu: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "flex-end",
    gap: 8,
  },
  control: {
    alignSelf: "flex-end",
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 16,
    backgroundColor: colors.surface,
    borderRadius: 20,
  },
});
