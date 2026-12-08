import { Pressable, StyleSheet, Text } from "react-native";
import { messages } from "@shaxda/i18n";
import { quickMatch } from "@shaxda/i18n/quick-match";
import { theme } from "@/theme";

export function Action({
  label,
  onPress,
  disabled = false,
  primary = false,
  selected,
  expanded,
  scaleCap,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  primary?: boolean;
  selected?: boolean;
  /** Set on a button that opens a menu. */
  expanded?: boolean;
  /** The largest text scale, for a button beside the board. */
  scaleCap?: number;
}) {
  return (
    <Pressable
      accessibilityRole={selected === undefined ? "button" : "radio"}
      accessibilityState={{ disabled, selected, expanded }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        (primary || selected) && styles.primary,
        (disabled || pressed) && styles.dim,
      ]}
    >
      <Text
        maxFontSizeMultiplier={scaleCap}
        style={[styles.label, (primary || selected) && styles.light]}
      >
        {label}
      </Text>
    </Pressable>
  );
}
export function errorText(code: string) {
  const online = messages.so.onlineGame;
  if (code === "account-pending-deletion")
    return online.identity.pendingDeletion;
  if (code === "signed-out") return online.identity.signIn;
  if (code === "incomplete-account") return online.identity.incomplete;
  if (code === "quickCancelled") return quickMatch.quickCancelled;
  return Object.hasOwn(online.errors, code)
    ? online.errors[code as keyof typeof online.errors]
    : online.connection.error;
}
const { colors, palette, typography, radii } = theme;
export const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, gap: 14, flexGrow: 1 },
  card: {
    padding: 16,
    gap: 10,
    borderRadius: radii.card,
    backgroundColor: colors.surface,
  },
  row: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 },
  gap: { gap: 10 },
  // Room for the sheet's close button beside the headline.
  result: { gap: 10, paddingHorizontal: 4 },
  notices: { gap: 2, paddingBottom: 2 },
  spacer: { flex: 1 },
  more: {
    width: 36,
    height: 36,
    borderRadius: 18,
    flexDirection: "row",
    gap: 3,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: palette.cream,
  },
  // Three drawn dots: the text font draws a row of middle dots as a dash.
  dot: { width: 4, height: 4, borderRadius: 2, backgroundColor: colors.text },
  sheetScroll: { maxHeight: 420 },
  waiting: { flexDirection: "row", alignItems: "center", gap: 10 },
  waitingText: { ...typography.label, flex: 1, color: colors.text },
  button: {
    minHeight: 44,
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.secondaryButton,
    backgroundColor: palette.cream,
  },
  primary: { backgroundColor: palette.walnut },
  dim: { opacity: 0.55 },
  light: { color: palette.paper },
  heading: { ...typography.heading, color: colors.text },
  body: { ...typography.body, color: colors.text },
  label: { ...typography.label, color: colors.text },
  error: { ...typography.body, color: colors.danger },
  input: {
    ...typography.body,
    color: colors.text,
    backgroundColor: palette.cream,
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: 10,
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: "flex-end",
    backgroundColor: "rgba(42,26,18,0.35)",
  },
  sheet: {
    padding: 20,
    paddingBottom: 36,
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    gap: 12,
  },
});
