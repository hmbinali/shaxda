import type { AiLevel } from "@shaxda/ai";
import { messages, siteContent } from "@shaxda/i18n";
import { appGame } from "@shaxda/i18n/app-game";
import { learnOnboarding } from "@shaxda/i18n/learn-onboarding";
import { quickMatch } from "@shaxda/i18n/quick-match";
import { router, useFocusEffect, type Href } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { subscribeSession } from "@/auth/session";
import TutorialOffer from "@/features/learn/TutorialOffer";
import {
  isUnfinished,
  loadComputerGame,
  loadGame,
} from "@/features/local/savedGame";
import { getAuthTokenSource } from "@/net/session";
import { theme } from "@/theme";
import { homeCopy } from "./copy";

const { so } = siteContent;
type Mode = { path: Href; id: string; title: string; detail: string };
const friend: Mode = {
  path: "/online",
  id: "invite",
  title: homeCopy.friend,
  detail: homeCopy.invite,
};
const local: Mode = {
  path: "/local",
  id: "local",
  title: so.nav.localPlay,
  detail: homeCopy.sharedDevice,
};
const computer: Mode = {
  path: "/local/ai",
  id: "ai",
  // The same words whether it is the main card or a row.
  title: learnOnboarding.game.playComputer,
  detail: homeCopy.levels,
};
const learn: Mode = {
  path: "/learn",
  id: "learn",
  title: so.nav.learnRules,
  detail: homeCopy.lessons,
};
// A guest can open quick match, but only an account can play it. The row
// says so before the tap.
const quickForGuest: Mode = {
  path: "/quickmatch",
  id: "quickmatch",
  title: quickMatch.title,
  detail: quickMatch.accountNeeded,
};

export default function HomeScreen() {
  // Everything here is read from the phone: no request leaves the app.
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [saved, setSaved] = useState<{
    computer: AiLevel | null;
    local: boolean;
  }>({ computer: null, local: false });
  const [lessonOffered, setLessonOffered] = useState(false);
  useFocusEffect(
    useCallback(() => {
      let active = true;
      const readSession = () =>
        void getAuthTokenSource()
          .getToken()
          .then(
            (token) => active && setSignedIn(!!token),
            () => active && setSignedIn(false),
          );
      readSession();
      void Promise.all([loadComputerGame(), loadGame()]).then(
        ([computerGame, localGame]) =>
          active &&
          setSaved({
            computer: isUnfinished(computerGame?.state)
              ? computerGame!.level
              : null,
            local: isUnfinished(localGame),
          }),
      );
      const unsubscribe = subscribeSession(readSession);
      return () => {
        active = false;
        unsubscribe();
      };
    }, []),
  );

  // The big card is the next thing this player can do. For an account that
  // is a rated quick match; for a guest it is a game against the computer,
  // once the lesson card above is gone.
  const guestHero = signedIn === false && !lessonOffered;
  const rows =
    signedIn === false
      ? guestHero
        ? [friend, local, quickForGuest, learn]
        : [friend, local, computer, quickForGuest, learn]
      : [friend, local, computer, learn];

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <Text
        accessibilityRole="header"
        maxFontSizeMultiplier={1.3}
        style={styles.heading}
      >
        {so.progression.tabs.play}
      </Text>
      {/* A new player sees the tutorial before the play modes. */}
      <TutorialOffer onShownChange={setLessonOffered} />
      {saved.computer && (
        <Row
          continued
          mode={{
            path: "/local/ai",
            id: "continue-ai",
            title: appGame.home.continueGame,
            detail:
              homeCopy.computer +
              " · " +
              appGame.computer.levels[saved.computer].name,
          }}
        />
      )}
      {saved.local && (
        <Row
          continued
          mode={{
            path: "/local",
            id: "continue-local",
            title: appGame.home.continueGame,
            detail: so.nav.localPlay,
          }}
        />
      )}
      {/* Link asChild drops a function style, so these rows push directly. */}
      {signedIn && (
        <Hero
          id="quickmatch"
          path="/quickmatch"
          badge={messages.so.ratedPlay.mode.rated}
          title={so.pages.history.row.quick}
          detail={quickMatch.alwaysRated}
        />
      )}
      {guestHero && (
        <Hero
          id="ai"
          path="/local/ai"
          title={learnOnboarding.game.playComputer}
          detail={homeCopy.levels}
        />
      )}
      {rows.map((mode) => (
        <Row key={mode.id} mode={mode} />
      ))}
    </ScrollView>
  );
}

function Hero({
  id,
  path,
  badge,
  title,
  detail,
}: {
  id: string;
  path: Href;
  badge?: string;
  title: string;
  detail: string;
}) {
  return (
    <Pressable
      testID={"home-" + id}
      accessibilityRole="link"
      accessibilityLabel={title}
      accessibilityHint={detail}
      onPress={() => router.push(path)}
      style={({ pressed }) => [styles.hero, pressed && styles.pressed]}
    >
      {badge && <Text style={styles.badge}>{badge}</Text>}
      {/* Two lines at most: a long word shrinks to fit and never breaks. */}
      <Text
        maxFontSizeMultiplier={1.3}
        numberOfLines={2}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
        style={styles.heroTitle}
      >
        {title}
      </Text>
      <Text style={styles.heroDetail}>{detail}</Text>
      <View
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        style={styles.board}
      >
        <View style={styles.innerBoard} />
        <View style={styles.stone} />
      </View>
    </Pressable>
  );
}

function Row({ mode, continued = false }: { mode: Mode; continued?: boolean }) {
  return (
    <Pressable
      onPress={() => router.push(mode.path)}
      testID={"home-" + mode.id}
      accessibilityRole="link"
      accessibilityLabel={mode.title}
      accessibilityHint={mode.detail}
      style={({ pressed }) => [
        styles.row,
        continued && styles.continued,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.words}>
        <Text style={styles.title}>{mode.title}</Text>
        <Text style={styles.detail}>{mode.detail}</Text>
      </View>
      <Text accessible={false} style={styles.arrow}>
        ›
      </Text>
    </Pressable>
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
    gap: spacing[6],
    backgroundColor: palette.walnut,
  },
  badge: { ...typography.label, color: palette.honey },
  heroTitle: { ...typography.heading, color: palette.paper },
  heroDetail: { ...typography.caption, color: palette.maple },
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
  // A game in progress stands out from the list of ways to start one.
  continued: { borderWidth: 2, borderColor: palette.honey },
  words: { flex: 1, gap: spacing[3] },
  title: { ...typography.body, fontWeight: "700", color: colors.text },
  detail: { ...typography.caption, color: colors.textMuted },
  arrow: { fontSize: 24, color: colors.textMuted },
  pressed: { opacity: 0.78 },
});
