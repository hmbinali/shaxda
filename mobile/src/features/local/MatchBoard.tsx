import type { AiLevel } from "@shaxda/ai";
import {
  legalActions,
  type GameAction,
  type PlayerId,
} from "@shaxda/game-engine";
import { messages } from "@shaxda/i18n";
import { useRef, useState, type RefObject } from "react";
import { Alert, Pressable, StyleSheet, Text } from "react-native";
import { useBoardSelection } from "@/board";
import { useEquippedSkin } from "@/features/collection/equippedSkin";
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
import type { AiMoveTiming } from "./aiTiming";
import { PlayerRail } from "./PlayerRail";
import { BoardWithTrays } from "./BoardWithTrays";
import { GameStage, StageCard } from "./GameStage";

const copy = messages.so.localGame;

interface MatchProps {
  position: Position;
  onAction: (action: GameAction) => void;
  onNewGame: () => void;
  computerLevel?: AiLevel;
  aiTiming?: RefObject<AiMoveTiming | undefined>;
}

export default function MatchBoard({
  position,
  onAction,
  onNewGame,
  computerLevel,
  aiTiming,
}: MatchProps) {
  const { state, lastAction } = position;
  const computer = computerLevel !== undefined;
  const [menu, setMenu] = useState(false);
  const sampleMenuLayout = useRef<(() => void) | undefined>(undefined);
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
  const equipped = useEquippedSkin();
  const selection = useBoardSelection(state, { enabled, onAction });
  const seating: SeatingInput = computer
    ? { orientation: "solo", viewer: "A" }
    : { orientation: "shared" };
  const { top, bottom, rotateTop } = resolveSeating(seating);

  // TODO(translation-review): Check the order of the phase and stone counts on both rails.
  function rail(player: PlayerId, flipped: boolean) {
    const name = !computer
      ? copy.playerNames[player]
      : player === "A"
        ? messages.so.onlineGame.youLabel
        : messages.so.onlineGame.opponentLabel;
    const railState = railStateFor(status, player);
    const label = railStateLabelKeyFor(
      railState,
      player,
      computer ? "A" : null,
    );
    const instruction = instructionKeyFor(status, player, seating);
    return (
      <PlayerRail state={state} player={player} flipped={flipped} name={name}>
        {computer && player === "B" && (
          <Text style={styles.status}>
            {messages.so.aiLevels[computerLevel]}
          </Text>
        )}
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

  const toggle = (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ expanded: menu }}
      style={styles.control}
      onPress={(event) => {
        if (__DEV__ && aiTiming) {
          const timing = aiTiming.current;
          const releasedAt = event?.nativeEvent?.timestamp;
          sampleMenuLayout.current =
            !menu && timing && typeof releasedAt === "number"
              ? () => timing.menuOpened(releasedAt)
              : undefined;
        }
        setMenu(!menu);
      }}
    >
      <Text style={styles.body}>{copy.tabletop.details}</Text>
    </Pressable>
  );

  return (
    <GameStage
      top={rail(top, rotateTop)}
      board={(size) => (
        <BoardWithTrays
          skin={equipped}
          state={state}
          lastAction={lastAction}
          interactive={enabled}
          perspective={bottom}
          {...selection}
          size={size}
        />
      )}
      bottom={rail(bottom, false)}
      controls={
        <>
          <Text style={styles.reason}>
            {state.endReason && copy.result.reasons[state.endReason]}
          </Text>
          {toggle}
        </>
      }
      onDismissMenu={() => setMenu(false)}
      menu={
        menu && (
          <StageCard
            testID="match-menu"
            onLayout={
              __DEV__ && aiTiming
                ? () => {
                    sampleMenuLayout.current?.();
                    sampleMenuLayout.current = undefined;
                  }
                : undefined
            }
          >
            <Pressable
              accessibilityRole="button"
              style={styles.item}
              onPress={confirmNewGame}
            >
              <Text style={styles.body}>{copy.controls.newGame}</Text>
            </Pressable>
            {resignation && (
              <Pressable
                accessibilityRole="button"
                style={styles.item}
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
          </StageCard>
        )
      }
    />
  );
}

const styles = StyleSheet.create({
  caption: { ...typography.caption, color: colors.textMuted },
  body: { ...typography.body, color: colors.text },
  reason: { ...typography.caption, color: colors.textMuted, flex: 1 },
  status: { ...typography.label, color: colors.textMuted },
  acting: { color: palette.clay },
  item: {
    minWidth: 180,
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: palette.cream,
  },
  control: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 16,
    backgroundColor: colors.surface,
    borderRadius: 20,
  },
});
