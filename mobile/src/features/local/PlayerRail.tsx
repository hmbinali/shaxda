import type { GameState, PlayerId } from "@shaxda/game-engine";
import { messages } from "@shaxda/i18n";
import type { ReactNode } from "react";
import { StyleSheet, Text, View, type TextProps } from "react-native";
import { PlayerTurnRing } from "@/feel";
import { colors } from "@/theme/colors";
import { typography } from "@/theme/typography";

const AVATAR = 36;

/**
 * The seats and controls share a page that does not scroll with the board.
 * Their text grows with the phone's text size up to here, so a very large
 * setting does not push the board off the screen. Sheets and menus, which
 * open over the page, scale freely.
 */
export const seatScaleCap = 1.3;

/** Text on a seat, or beside the board. */
export function SeatText(props: TextProps) {
  return <Text maxFontSizeMultiplier={seatScaleCap} {...props} />;
}

export function PlayerRail({
  state,
  player,
  flipped = false,
  name = messages.so.localGame.playerNames[player],
  children,
  trailing,
}: {
  state: GameState;
  player: PlayerId;
  flipped?: boolean;
  name?: string;
  children?: ReactNode;
  /** A small control at the end of the seat, such as the opponent's menu. */
  trailing?: ReactNode;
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
        <SeatText style={styles.name}>{name}</SeatText>
        {children}
      </View>
      {trailing}
    </View>
  );
}

const styles = StyleSheet.create({
  rail: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 6,
    gap: 10,
  },
  flipped: { transform: [{ rotate: "180deg" }] },
  avatar: { width: AVATAR, height: AVATAR, borderRadius: AVATAR / 2 },
  details: { flex: 1 },
  // The seat is a caption for the board, so the name is smaller than a
  // page heading.
  name: {
    ...typography.heading,
    fontSize: 20,
    lineHeight: 24,
    color: colors.text,
  },
});
