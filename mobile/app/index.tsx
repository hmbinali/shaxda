import {
  applyAction,
  createInitialState,
  type GameAction,
} from "@shaxda/game-engine";
import { appMetadata } from "@shaxda/shared";
import { useCallback, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Board, useBoardSelection } from "../src/board";
import { colors } from "../src/theme/colors";

// M0 smoke screen: a tap-only local game on one device. Lanes replace it.
export default function SmokeScreen() {
  const [game, setGame] = useState(() => ({
    state: createInitialState("A"),
    lastAction: null as {
      action: GameAction;
      formedJare: boolean;
      nonce: number;
    } | null,
  }));

  const onAction = useCallback((action: GameAction) => {
    setGame((current) => {
      const result = applyAction(current.state, action);
      if (!result.ok) return current;
      const formedJare =
        action.type === "move" && result.state.phase === "capture";
      return {
        state: result.state,
        lastAction: {
          action,
          formedJare,
          nonce: (current.lastAction?.nonce ?? 0) + 1,
        },
      };
    });
  }, []);

  const { state, lastAction } = game;
  const selection = useBoardSelection(state, { onAction });
  const acting = state.players[state.currentPlayer];

  return (
    <View style={styles.screen}>
      <Text>{appMetadata.name} waa diyaar</Text>
      <Text>Waxaad haysataa {acting.inHand} dhagax.</Text>
      <View style={styles.board}>
        <Board
          state={state}
          selected={selection.selected}
          interactive={state.phase !== "gameOver"}
          onPointPress={selection.onPointPress}
          onCancelSelection={selection.onCancelSelection}
          lastAction={lastAction}
          invalidNonce={selection.invalidNonce}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: colors.background,
  },
  board: { width: "92%", marginTop: 16 },
});
