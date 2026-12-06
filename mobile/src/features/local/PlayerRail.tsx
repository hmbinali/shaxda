import type { GameState, PlayerId } from "@shaxda/game-engine";
import { messages } from "@shaxda/i18n";
import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { PlayerTurnRing } from "@/feel";
import { colors } from "@/theme/colors";
import { sizes } from "@/theme/layout";
import { typography } from "@/theme/typography";

export function PlayerRail({
  state,
  player,
  flipped = false,
  name = messages.so.localGame.playerNames[player],
  children,
}: {
  state: GameState;
  player: PlayerId;
  flipped?: boolean;
  name?: string;
  children?: ReactNode;
}) {
  return (
    <View
      testID={`rail-${player}`}
      style={[styles.rail, flipped && styles.flipped]}
    >
      <View
        testID={`avatar-${player}`}
        aria-hidden
        style={[
          styles.avatar,
          {
            backgroundColor:
              player === "A" ? colors.pieceDark : colors.pieceLight,
          },
        ]}
      >
        <PlayerTurnRing state={state} player={player} />
      </View>
      <View style={styles.details}>
        <Text style={styles.name}>{name}</Text>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  rail: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    gap: 10,
  },
  flipped: { transform: [{ rotate: "180deg" }] },
  avatar: {
    width: sizes.avatar,
    height: sizes.avatar,
    borderRadius: sizes.avatar / 2,
  },
  details: { flex: 1, gap: 2 },
  name: { ...typography.heading, color: colors.text },
});
