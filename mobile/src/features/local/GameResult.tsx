import { appGame } from "@shaxda/i18n/app-game";
import { StyleSheet, Text, View } from "react-native";
import { Action } from "@/features/online/controls";
import { colors } from "@/theme/colors";
import { typography } from "@/theme/typography";
import { StageCard } from "./GameStage";

/**
 * The end of a local or computer game: who won and how, a new game, and a
 * way out. It can be closed to look at the final position.
 */
export function GameResult({
  label,
  heading,
  reason,
  actions,
  onHide,
}: {
  /** A small line above the headline, such as "Guuleystay". */
  label?: string;
  heading: string;
  reason?: string;
  actions: { label: string; onPress: () => void }[];
  onHide: () => void;
}) {
  return (
    <StageCard
      testID="game-result"
      onClose={onHide}
      closeLabel={appGame.result.hide}
    >
      <View accessibilityLiveRegion="polite" style={styles.text}>
        {label && <Text style={styles.label}>{label}</Text>}
        <Text
          accessibilityRole="header"
          maxFontSizeMultiplier={1.3}
          style={styles.heading}
        >
          {heading}
        </Text>
        {reason && <Text style={styles.body}>{reason}</Text>}
      </View>
      <View style={styles.actions}>
        {actions.map((action, index) => (
          <View key={action.label} style={index === 0 && styles.main}>
            <Action
              primary={index === 0}
              label={action.label}
              onPress={action.onPress}
            />
          </View>
        ))}
      </View>
    </StageCard>
  );
}

const styles = StyleSheet.create({
  // Room for the close button in the corner.
  text: { gap: 2, paddingRight: 40, paddingHorizontal: 4 },
  label: { ...typography.label, color: colors.textMuted },
  heading: { ...typography.heading, color: colors.text },
  body: { ...typography.body, color: colors.text },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingTop: 4 },
  main: { flexGrow: 1 },
});
