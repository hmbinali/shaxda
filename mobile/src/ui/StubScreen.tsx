import { Pressable, StyleSheet, Text, View } from "react-native";
import { theme } from "../theme";

type StubScreenProps = {
  title: string;
  lane?: string;
  /** Said under the title, in place of the construction line. */
  message?: string;
  /** One way forward, for a page with nothing else on it. */
  action?: { label: string; onPress: () => void };
};

const status = "Waa la dhisayaa."; // TODO(translation-review)

export default function StubScreen({
  title,
  message = status,
  action,
}: StubScreenProps) {
  return (
    <View style={styles.screen}>
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      <Text style={styles.status}>{message}</Text>
      {action && (
        <Pressable
          testID="stub-action"
          accessibilityRole="button"
          onPress={action.onPress}
          style={({ pressed }) => [styles.button, pressed && styles.pressed]}
        >
          <Text style={styles.buttonText}>{action.label}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    justifyContent: "center",
    padding: theme.spacing[24],
    gap: theme.spacing[8],
    backgroundColor: theme.colors.background,
  },
  title: { ...theme.typography.title, color: theme.colors.text },
  status: { ...theme.typography.body, color: theme.colors.textMuted },
  button: {
    marginTop: theme.spacing[16],
    minHeight: theme.sizes.primaryButtonMinHeight,
    paddingHorizontal: theme.spacing[16],
    alignItems: "center",
    justifyContent: "center",
    borderRadius: theme.radii.primaryButton,
    backgroundColor: theme.palette.walnut,
  },
  pressed: { opacity: 0.6 },
  buttonText: { ...theme.typography.label, color: theme.palette.white },
});
