import { messages, siteContent } from "@shaxda/i18n";
import { router, type Href } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import TutorialOffer from "@/features/learn/TutorialOffer";
import { theme } from "@/theme";
import { homeCopy } from "./copy";

const { so } = siteContent;
const modes = [
  {
    path: "/online",
    id: "invite",
    title: homeCopy.friend,
    detail: homeCopy.invite,
  },
  {
    path: "/local",
    id: "local",
    title: so.nav.localPlay,
    detail: homeCopy.sharedDevice,
  },
  {
    path: "/local/ai",
    id: "ai",
    title: homeCopy.computer,
    detail: homeCopy.levels,
  },
  {
    path: "/learn",
    id: "learn",
    title: so.nav.learnRules,
    detail: homeCopy.lessons,
  },
] as const;

export default function HomeScreen() {
  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <Text accessibilityRole="header" style={styles.heading}>
        {so.progression.tabs.play}
      </Text>
      {/* A new player sees the tutorial before the play modes. */}
      <TutorialOffer />
      {/* Link asChild drops a function style, so these rows push directly. */}
      <Pressable
        testID="home-quickmatch"
        accessibilityRole="link"
        onPress={() => router.push("/quickmatch")}
        style={({ pressed }) => [styles.hero, pressed && styles.pressed]}
      >
        <Text style={styles.badge}>{messages.so.ratedPlay.mode.rated}</Text>
        <Text style={styles.heroTitle}>{so.pages.history.row.quick}</Text>
        <View
          accessible={false}
          importantForAccessibility="no-hide-descendants"
          style={styles.board}
        >
          <View style={styles.innerBoard} />
          <View style={styles.stone} />
        </View>
      </Pressable>
      {modes.map((mode) => (
        <Pressable
          key={mode.path}
          onPress={() => router.push(mode.path satisfies Href)}
          testID={"home-" + mode.id}
          accessibilityRole="link"
          accessibilityLabel={mode.title}
          accessibilityHint={mode.detail}
          style={({ pressed }) => [styles.row, pressed && styles.pressed]}
        >
          <View style={styles.words}>
            <Text style={styles.title}>{mode.title}</Text>
            <Text style={styles.detail}>{mode.detail}</Text>
          </View>
          <Text accessible={false} style={styles.arrow}>
            ›
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}
const { colors, palette, typography, radii, sizes, spacing } = theme;
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  content: {
    alignSelf: "center",
    width: "100%",
    maxWidth: 620,
    gap: spacing[10],
    padding: spacing[18],
    paddingBottom: spacing[28],
  },
  heading: {
    ...typography.heading,
    color: colors.text,
    marginVertical: spacing[6],
  },
  hero: {
    minHeight: 118,
    overflow: "hidden",
    borderRadius: radii.hero,
    padding: spacing[20],
    paddingRight: 76,
    justifyContent: "center",
    gap: spacing[8],
    backgroundColor: palette.walnut,
  },
  badge: { ...typography.label, color: palette.honey },
  heroTitle: { ...typography.title, color: palette.paper },
  board: {
    position: "absolute",
    right: -22,
    top: 46,
    width: 86,
    height: 86,
    transform: [{ rotate: "12deg" }],
    borderColor: palette.honey,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  innerBoard: {
    width: 54,
    height: 54,
    borderWidth: 2,
    borderColor: palette.honey,
  },
  stone: {
    position: "absolute",
    left: 8,
    top: 8,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: palette.maple,
  },
  row: {
    borderRadius: radii.card,
    paddingHorizontal: spacing[18],
    paddingVertical: spacing[10],
    backgroundColor: colors.surface,
    minHeight: sizes.modeRowMinHeight,
    flexDirection: "row",
    gap: spacing[12],
    alignItems: "center",
  },
  words: { flex: 1, gap: spacing[3] },
  title: { ...typography.body, fontWeight: "700", color: colors.text },
  detail: { ...typography.caption, color: colors.textMuted },
  arrow: { fontSize: 24, color: colors.textMuted },
  pressed: { opacity: 0.78 },
});
