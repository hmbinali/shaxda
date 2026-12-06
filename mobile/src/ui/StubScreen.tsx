import { StyleSheet, Text, View } from "react-native";
import { theme } from "../theme";

type StubScreenProps = {
  title: string;
  lane?: string;
};

const status = "Waa la dhisayaa."; // TODO(translation-review)

export default function StubScreen({ title }: StubScreenProps) {
  return (
    <View style={styles.screen}>
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      <Text style={styles.status}>{status}</Text>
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
});
