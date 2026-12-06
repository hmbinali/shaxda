import {
  getActingPlayer,
  type GameState,
  type PlayerId,
} from "@shaxda/game-engine";
import { useEffect, useState } from "react";
import { Animated, StyleSheet } from "react-native";
import { palette } from "../theme/colors";
import { useReducedMotion } from "./useReducedMotion";

// Mount inside the screen's circular avatar wrapper; all dimensions follow
// the wrapper so larger type and tablet layouts can size the rail freely.
export function PlayerTurnRing({
  state,
  player,
}: {
  state: GameState;
  player: PlayerId;
}) {
  const active =
    state.phase !== "gameOver" && getActingPlayer(state) === player;
  const [opacity] = useState(() => new Animated.Value(active ? 1 : 0));
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) {
      opacity.setValue(active ? 1 : 0);
      return;
    }
    const change = Animated.timing(opacity, {
      toValue: active ? 1 : 0,
      duration: 140,
      useNativeDriver: true,
    });
    change.start();
    return () => change.stop();
  }, [active, reduced, opacity]);
  return (
    <Animated.View
      accessible={false}
      importantForAccessibility="no"
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        {
          borderWidth: 3,
          borderColor: palette.honey,
          borderRadius: 999,
          opacity,
        },
      ]}
    />
  );
}
