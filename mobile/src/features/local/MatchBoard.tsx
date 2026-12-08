import type { AiLevel } from "@shaxda/ai";
import {
  legalActions,
  type GameAction,
  type GameState,
  type PlayerId,
} from "@shaxda/game-engine";
import { messages, siteContent } from "@shaxda/i18n";
import { appGame } from "@shaxda/i18n/app-game";
import { useRef, useState, type RefObject } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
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
import { PlayerRail, SeatText } from "./PlayerRail";
import { BoardWithTrays } from "./BoardWithTrays";
import { Action } from "@/features/online/controls";
import { GameResult } from "./GameResult";
import { GameStage, StageCard } from "./GameStage";

const copy = messages.so.localGame;

interface MatchProps {
  position: Position;
  onAction: (action: GameAction) => void;
  onNewGame: () => void;
  /** Leaves the game screen. The result sheet offers it. */
  onExit?: () => void;
  computerLevel?: AiLevel;
  aiTiming?: RefObject<AiMoveTiming | undefined>;
}

export default function MatchBoard({
  position,
  onAction,
  onNewGame,
  onExit,
  computerLevel,
  aiTiming,
}: MatchProps) {
  const { state, lastAction } = position;
  const computer = computerLevel !== undefined;
  const [menu, setMenu] = useState(false);
  // The finished position whose result sheet the player closed.
  const [resultHidden, setResultHidden] = useState<GameState | null>(null);
  const over = state.phase === "gameOver";
  // A resignation belongs to the position it was asked in: a move in between
  // withdraws the question. A new game can be confirmed at any time.
  const [question, setQuestion] = useState<{
    state?: GameState;
    prompt: string;
    onConfirm: () => void;
  } | null>(null);
  const asked =
    question && (!question.state || question.state === state) ? question : null;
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
        : appGame.computer.name;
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
          <SeatText style={styles.status}>
            {appGame.computer.levels[computerLevel].name}
          </SeatText>
        )}
        <SeatText style={styles.caption}>
          {copy.phases[state.phase]} · {copy.inHandLabel}{" "}
          {state.players[player].inHand} · {copy.capturedLabel}{" "}
          {state.players[player].captured}
        </SeatText>
        <SeatText
          accessibilityLiveRegion="polite"
          style={[styles.status, railState === "acting" && styles.acting]}
        >
          {state.phase === "gameOver" && state.winner === null
            ? copy.result.drawLabel
            : computer && player === "B" && railState === "acting"
              ? appGame.computer.thinking
              : instruction
                ? copy.tabletop.instructions[instruction]
                : copy.tabletop.states[label]}
        </SeatText>
      </PlayerRail>
    );
  }
  function startNewGame() {
    setMenu(false);
    onNewGame();
  }
  function confirmNewGame() {
    if (over) return startNewGame();
    setMenu(false);
    setQuestion({ prompt: copy.prompts.newGame, onConfirm: startNewGame });
  }
  function resultText() {
    if (state.winner === null) return { heading: copy.result.drawLabel };
    if (computer)
      return {
        heading:
          siteContent.so.pages.match.playerResult[
            state.winner === "A" ? "win" : "loss"
          ],
      };
    return {
      label: copy.result.winnerLabel,
      heading: copy.playerNames[state.winner],
    };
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
      <SeatText style={styles.body}>{copy.tabletop.details}</SeatText>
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
          viewer={computer ? "A" : undefined}
          {...selection}
          size={size}
        />
      )}
      bottom={rail(bottom, false)}
      controls={
        <>
          {over && (
            <Action
              primary
              label={appGame.result.show}
              onPress={() => setResultHidden(null)}
            />
          )}
          <View style={styles.spacer} />
          {toggle}
        </>
      }
      sheet={
        asked ? (
          <StageCard testID="game-question">
            <Text style={styles.body}>{asked.prompt}</Text>
            <View style={styles.row}>
              <Action
                label={copy.tabletop.cancel}
                onPress={() => setQuestion(null)}
              />
              <Action
                primary
                label={copy.tabletop.confirm}
                onPress={() => {
                  setQuestion(null);
                  asked.onConfirm();
                }}
              />
            </View>
          </StageCard>
        ) : (
          over &&
          resultHidden !== state && (
            <GameResult
              {...resultText()}
              reason={
                state.endReason
                  ? copy.result.reasons[state.endReason]
                  : undefined
              }
              actions={[
                { label: copy.controls.newGame, onPress: startNewGame },
                ...(onExit
                  ? [{ label: copy.controls.exit, onPress: onExit }]
                  : []),
              ]}
              onHide={() => setResultHidden(state)}
            />
          )
        )
      }
      onDismissMenu={() => setMenu(false)}
      menu={
        menu && (
          <StageCard
            dense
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
            {/* One row, so the menu stays below the near seat. It wraps
                only when large text leaves no room. */}
            <View style={styles.row}>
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
                  onPress={() => {
                    setMenu(false);
                    setQuestion({
                      state,
                      prompt: copy.prompts.resign,
                      onConfirm: () => onAction(resignation),
                    });
                  }}
                >
                  <Text style={styles.body}>{copy.controls.resign}</Text>
                </Pressable>
              )}
            </View>
          </StageCard>
        )
      }
    />
  );
}

const styles = StyleSheet.create({
  caption: { ...typography.caption, color: colors.textMuted },
  body: { ...typography.body, color: colors.text },
  spacer: { flex: 1 },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  status: { ...typography.label, color: colors.textMuted },
  acting: { color: palette.clay },
  item: {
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
