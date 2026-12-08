import { AI_LEVELS, type AiLevel } from "@shaxda/ai";
import { appGame } from "@shaxda/i18n/app-game";
import {
  createInitialState,
  getActingPlayer,
  type GameState,
} from "@shaxda/game-engine";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import MatchBoard from "@/features/local/MatchBoard";
import { scheduleComputerMove } from "@/features/local/computerMove";
import { AiMoveTiming } from "@/features/local/aiTiming";
import {
  isUnfinished,
  loadComputerGame,
  saveComputerGame,
} from "@/features/local/savedGame";
import { useMatch } from "@/features/local/useMatch";
import { colors, palette } from "@/theme/colors";
import { typography } from "@/theme/typography";

const copy = appGame.computer;

function ComputerGame({
  level,
  initial,
  onNewGame,
}: {
  level: AiLevel;
  initial: GameState;
  onNewGame: () => void;
}) {
  // Every move is saved, so leaving the screen never loses the game.
  const persist = useCallback(
    (state: GameState) => void saveComputerGame({ level, state }),
    [level],
  );
  const { position, play } = useMatch(initial, persist);
  const timing = useRef<AiMoveTiming | undefined>(undefined);
  useFocusEffect(
    useCallback(() => {
      if (
        position.state.phase === "gameOver" ||
        getActingPlayer(position.state) !== "B"
      )
        return;
      if (__DEV__)
        timing.current = new AiMoveTiming(level, position.state.phase);
      return scheduleComputerMove(
        position.state,
        level,
        Math.floor(Math.random() * 2 ** 32),
        play,
        timing.current,
      );
    }, [position, level, play]),
  );
  return (
    <MatchBoard
      position={position}
      onAction={play}
      onNewGame={onNewGame}
      onExit={() => router.back()}
      computerLevel={level}
      aiTiming={__DEV__ ? timing : undefined}
    />
  );
}

export default function AiScreen() {
  // `undefined` while the saved game is read.
  const [last, setLast] = useState<AiLevel | null | undefined>(undefined);
  const [game, setGame] = useState<{
    level: AiLevel;
    initial: GameState;
  } | null>(null);
  useEffect(() => {
    let active = true;
    void loadComputerGame().then((saved) => {
      if (!active) return;
      if (saved?.state && isUnfinished(saved.state))
        setGame({ level: saved.level, initial: saved.state });
      setLast(saved?.level ?? null);
    });
    return () => {
      active = false;
    };
  }, []);
  if (last === undefined)
    return (
      <View style={styles.picker}>
        <ActivityIndicator color={palette.walnut} />
      </View>
    );
  if (game)
    return (
      <ComputerGame
        level={game.level}
        initial={game.initial}
        onNewGame={() => {
          // The level stays as the suggestion; the old game is not resumed.
          void saveComputerGame({ level: game.level, state: null });
          setLast(game.level);
          setGame(null);
        }}
      />
    );
  return (
    <View style={styles.picker}>
      <Text
        accessibilityRole="header"
        maxFontSizeMultiplier={1.3}
        style={styles.heading}
      >
        {copy.pickLevel}
      </Text>
      {AI_LEVELS.map((level) => {
        const suggested = level === (last ?? AI_LEVELS[0]);
        return (
          <Pressable
            accessibilityRole="button"
            key={level}
            testID={"ai-level-" + level}
            style={({ pressed }) => [
              styles.level,
              suggested && styles.suggested,
              pressed && styles.pressed,
            ]}
            onPress={() => setGame({ level, initial: createInitialState("A") })}
          >
            <Text style={[styles.name, suggested && styles.light]}>
              {copy.levels[level].name}
            </Text>
            <Text style={[styles.hint, suggested && styles.light]}>
              {copy.levels[level].hint}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  picker: {
    flex: 1,
    justifyContent: "center",
    padding: 24,
    gap: 12,
    backgroundColor: colors.background,
  },
  heading: { ...typography.heading, color: colors.text, marginBottom: 4 },
  level: {
    minHeight: 72,
    borderRadius: 20,
    paddingHorizontal: 20,
    paddingVertical: 14,
    justifyContent: "center",
    gap: 2,
    backgroundColor: colors.surface,
  },
  // The level played last, or the easy one for a first game.
  suggested: { backgroundColor: palette.walnut },
  pressed: { opacity: 0.78 },
  name: {
    ...typography.body,
    fontSize: 18,
    fontWeight: "700",
    color: colors.text,
  },
  hint: { ...typography.caption, color: colors.textMuted },
  light: { color: palette.paper },
});
