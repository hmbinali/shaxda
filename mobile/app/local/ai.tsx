import { AI_LEVELS, type AiLevel } from "@shaxda/ai";
import { messages } from "@shaxda/i18n";
import { createInitialState, getActingPlayer } from "@shaxda/game-engine";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import MatchBoard from "@/features/local/MatchBoard";
import { scheduleComputerMove } from "@/features/local/computerMove";
import { AiMoveTiming } from "@/features/local/aiTiming";
import { useMatch } from "@/features/local/useMatch";
import { colors } from "@/theme/colors";
import { typography } from "@/theme/typography";

function ComputerGame({
  level,
  onNewGame,
}: {
  level: AiLevel;
  onNewGame: () => void;
}) {
  const [initial] = useState(() => createInitialState("A"));
  const { position, play } = useMatch(initial);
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
  const [level, setLevel] = useState<AiLevel | null>(null);
  if (level !== null)
    return <ComputerGame level={level} onNewGame={() => setLevel(null)} />;
  return (
    <View style={styles.picker}>
      {AI_LEVELS.map((level) => (
        <Pressable
          accessibilityRole="button"
          key={level}
          style={styles.level}
          onPress={() => setLevel(level)}
        >
          <Text style={styles.name}>{messages.so.aiLevels[level]}</Text>
        </Pressable>
      ))}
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
  level: {
    minHeight: 56,
    borderRadius: 20,
    paddingHorizontal: 20,
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  name: { ...typography.heading, color: colors.text },
});
