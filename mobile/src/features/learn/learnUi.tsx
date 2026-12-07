import { Pressable, StyleSheet, Text } from "react-native";
import { colors, palette } from "@/theme/colors";
import { typography } from "@/theme/typography";

export function LessonButton({
  title,
  onPress,
}: {
  title: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      style={styles.button}
      onPress={onPress}
    >
      <Text style={styles.label}>{title}</Text>
    </Pressable>
  );
}

export const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  content: {
    width: "100%",
    maxWidth: 620,
    alignSelf: "center",
    padding: 16,
    gap: 12,
  },
  card: {
    gap: 10,
    padding: 16,
    backgroundColor: colors.surface,
    borderRadius: 16,
  },
  heading: { ...typography.heading, color: colors.text },
  body: { ...typography.body, color: colors.text },
  label: { ...typography.label, color: colors.text },
  button: {
    // Cream stays visible on both the white card and the paper page.
    backgroundColor: palette.cream,
    minHeight: 48,
    borderRadius: 16,
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  hint: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    backgroundColor: colors.surface,
    borderRadius: 16,
  },
  hintText: { flex: 1, gap: 2 },
  hiddenHint: { opacity: 0 },
});
