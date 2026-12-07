import { siteContent } from "@shaxda/i18n";
import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors } from "@/theme/colors";
import { typography } from "@/theme/typography";
import { useCollection } from "./equippedSkin";
import { BoardPreview } from "./Previews";

const { picker, boards, stones } = siteContent.so.progression;
export function CollectionEntry() {
  const { access, equipped, progress, busy } = useCollection();
  if (
    access === "loading" ||
    (access === "owner" && busy && !progress) ||
    (progress && progress.dhibco === undefined)
  )
    return null;
  const level = access === "guest" ? 1 : progress?.level;
  const description = [
    boards[equipped.board],
    stones[equipped.stones],
    level && picker.openCount.replace("{n}", String(level)),
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={[picker.title, description].join(", ")}
      onPress={() => router.push("/account/collection")}
      style={styles.row}
    >
      <BoardPreview {...equipped} size={60} />
      <View style={styles.details}>
        <Text style={styles.title}>{picker.title}</Text>
        <Text style={styles.detail}>{description}</Text>
      </View>
      <Text aria-hidden style={styles.chevron}>
        ›
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: colors.surface,
    borderRadius: 20,
  },
  details: { flex: 1, gap: 2 },
  title: {
    ...typography.label,
    fontSize: 16,
    lineHeight: 21,
    color: colors.text,
  },
  detail: { ...typography.caption, color: colors.textMuted },
  chevron: { fontSize: 24, color: colors.textMuted },
});
