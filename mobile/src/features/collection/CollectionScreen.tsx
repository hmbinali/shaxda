import { messages, siteContent } from "@shaxda/i18n";
import { appRecords } from "@shaxda/i18n/app-records";
import { BottomInset } from "@/features/BottomInset";
import { COSMETIC_CATALOG } from "@shaxda/shared";
import type { Equipped } from "@shaxda/shared/progression-view";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useRef, useState, type ComponentRef } from "react";
import {
  AccessibilityInfo,
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { colors, palette } from "@/theme/colors";
import { radii, sizes } from "@/theme/layout";
import { typography } from "@/theme/typography";
import {
  equipCosmetic,
  refreshCollection,
  useCollection,
} from "./equippedSkin";
import { BoardPreview, StonePreview } from "./Previews";

const words = siteContent.so.progression;
const { picker } = words;
const { retry, signInAction } = messages.so.onlineGame.identity;
const copy = appRecords.collection;

function SignIn() {
  return (
    <Pressable
      accessibilityRole="link"
      style={styles.signIn}
      onPress={() => router.push("/login")}
    >
      <Text style={styles.signInLabel}>{signInAction}</Text>
    </Pressable>
  );
}

function NextLevel({
  level,
  dhibco,
  nextAt,
}: {
  level: number;
  dhibco: number;
  nextAt: number;
}) {
  const next = words.level.next
    .replace("{n}", String(level + 1))
    .replace("{board}", words.boards[COSMETIC_CATALOG.board[level].id])
    .replace("{stones}", words.stones[COSMETIC_CATALOG.stones[level].id]);
  const points = words.level.progress
    .replace("{n}", String(dhibco))
    .replace("{m}", String(nextAt));
  return (
    <View style={styles.next}>
      <View style={styles.sectionHeading}>
        <Text style={styles.nextTitle}>{next}</Text>
        <Text style={styles.detail}>{points}</Text>
      </View>
      <View aria-hidden style={styles.track}>
        <View style={[styles.fill, { width: `${(100 * dhibco) / nextAt}%` }]} />
      </View>
    </View>
  );
}

type TileProps = {
  name: string;
  unlockLevel: number;
  level?: number;
  /** A guest may tap every item: each tap answers with the way to sign in. */
  guest: boolean;
  selected: boolean;
  busy: boolean;
  onPress: () => void;
  width: number;
  children: React.ReactNode;
};
function Tile({
  name,
  unlockLevel,
  level,
  guest,
  selected,
  busy,
  onPress,
  width,
  children,
}: TileProps) {
  const locked = level !== undefined && unlockLevel > level;
  const label = words.level.label.replace("{n}", String(unlockLevel));
  const state = selected
    ? picker.current
    : level === undefined
      ? undefined
      : locked
        ? picker.locked
        : picker.open;
  // A locked item stays enabled, so a tap can say which level opens it.
  const disabled = !guest && (selected || busy || level === undefined);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[name, label, state].filter(Boolean).join(", ")}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.item, { width }]}
    >
      <View
        aria-hidden
        pointerEvents="none"
        style={[styles.preview, selected && styles.selected]}
      >
        {children}
        {locked && (
          <View style={styles.badge}>
            <View style={styles.shackle} />
            <View style={styles.lockBody} />
          </View>
        )}
      </View>
      <Text
        style={[
          styles.name,
          locked && styles.muted,
          selected && styles.currentName,
        ]}
      >
        {name}
      </Text>
      {(selected || locked || level === undefined) && (
        <Text style={styles.caption}>{selected ? picker.current : label}</Text>
      )}
    </Pressable>
  );
}

export function CollectionScreen() {
  const { access, equipped, progress, busy, notice } = useCollection();
  useFocusEffect(
    useCallback(() => {
      void refreshCollection();
    }, []),
  );
  const { width, fontScale } = useWindowDimensions();
  const available = Math.min(width, 600) - 40;
  const columns = Math.max(
    1,
    Math.min(5, Math.floor(available / (70 * Math.max(1, fontScale)))),
  );
  const itemWidth = Math.floor(available / columns);
  const size = Math.min(62, itemWidth - 8);
  const guest = access === "guest";
  const level = guest ? 1 : progress?.level;
  // One hint answers the last tap. A sign-in or a new level makes it stale.
  const scope = access + ":" + level;
  const [hint, setHint] = useState<{
    kind: keyof Equipped;
    text: string;
    scope: string;
  } | null>(null);
  // A guest has one sign-in prompt, at the top. A tap brings it into view
  // and marks it, so the page never shows the same line and button twice.
  const page = useRef<ComponentRef<typeof ScrollView>>(null);
  const [asked, setAsked] = useState(false);
  function choose<K extends keyof Equipped>(
    kind: K,
    id: Equipped[K],
    name: string,
    unlockLevel: number,
  ) {
    if (guest) {
      setAsked(true);
      page.current?.scrollTo({ y: 0, animated: true });
      if (Platform.OS === "ios")
        AccessibilityInfo.announceForAccessibility(picker.signIn);
      return;
    }
    const text =
      level !== undefined && unlockLevel > level
        ? copy.lockedAt
            .replace("{name}", name)
            .replace("{n}", String(unlockLevel))
        : null;
    if (!text) {
      setHint(null);
      void equipCosmetic(kind, id);
      return;
    }
    setHint({ kind, text, scope });
    // TalkBack reads the live region below; VoiceOver needs to be told.
    if (Platform.OS === "ios") AccessibilityInfo.announceForAccessibility(text);
  }
  function section(kind: keyof Equipped) {
    return (
      <View style={styles.section}>
        <View style={styles.sectionHeading}>
          <Text accessibilityRole="header" style={styles.sectionTitle}>
            {kind === "board" ? picker.boards : picker.stones}
          </Text>
          {level !== undefined && (
            <Text style={styles.count}>
              {picker.openCount.replace("{n}", String(level))}
            </Text>
          )}
        </View>
        <View style={styles.grid}>
          {kind === "board"
            ? COSMETIC_CATALOG.board.map(({ id, unlockLevel }) => (
                <Tile
                  key={id}
                  name={words.boards[id]}
                  unlockLevel={unlockLevel}
                  level={level}
                  guest={guest}
                  selected={id === equipped.board}
                  busy={busy}
                  onPress={() =>
                    choose("board", id, words.boards[id], unlockLevel)
                  }
                  width={itemWidth}
                >
                  <BoardPreview
                    board={id}
                    stones={equipped.stones}
                    size={size}
                  />
                </Tile>
              ))
            : COSMETIC_CATALOG.stones.map(({ id, unlockLevel }) => (
                <Tile
                  key={id}
                  name={words.stones[id]}
                  unlockLevel={unlockLevel}
                  level={level}
                  guest={guest}
                  selected={id === equipped.stones}
                  busy={busy}
                  onPress={() =>
                    choose("stones", id, words.stones[id], unlockLevel)
                  }
                  width={itemWidth}
                >
                  <StonePreview id={id} size={size} />
                </Tile>
              ))}
        </View>
        {hint?.kind === kind && hint.scope === scope && (
          <View style={styles.hint}>
            <Text
              testID="collection-hint"
              accessibilityRole="alert"
              accessibilityLiveRegion="polite"
              style={styles.hintText}
            >
              {hint.text}
            </Text>
          </View>
        )}
      </View>
    );
  }
  return (
    <ScrollView
      ref={page}
      style={styles.page}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
    >
      <View style={styles.hero}>
        <BoardPreview {...equipped} size={Math.min(112, available / 3)} />
        <View style={styles.heroText}>
          <Text style={styles.eyebrow}>{picker.current}</Text>
          <Text style={styles.boardName}>{words.boards[equipped.board]}</Text>
          <Text style={styles.detail}>
            {messages.so.localGame.piecesLabel}: {words.stones[equipped.stones]}
          </Text>
        </View>
      </View>
      {guest && (
        <View
          testID="collection-sign-in"
          style={[styles.hint, asked && styles.asked]}
        >
          <Text
            accessibilityRole={asked ? "alert" : undefined}
            accessibilityLiveRegion={asked ? "polite" : undefined}
            style={styles.hintText}
          >
            {picker.signIn}
          </Text>
          <SignIn />
        </View>
      )}
      {busy && <ActivityIndicator color={palette.walnut} />}
      {notice && (
        <View style={styles.status}>
          <Text
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            style={styles.detail}
          >
            {picker[notice]}
          </Text>
          {notice !== "chosen" && (
            <Pressable
              disabled={busy}
              style={styles.action}
              accessibilityRole="button"
              onPress={() => void refreshCollection()}
            >
              <Text style={styles.actionLabel}>{retry}</Text>
            </Pressable>
          )}
        </View>
      )}
      {section("board")}
      {section("stones")}
      {progress?.dhibco !== undefined && progress.nextAt != null && (
        <NextLevel
          level={progress.level}
          dhibco={progress.dhibco}
          nextAt={progress.nextAt}
        />
      )}
      <BottomInset />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  content: {
    width: "100%",
    maxWidth: 600,
    alignSelf: "center",
    padding: 20,
    gap: 16,
  },
  hero: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 28,
    borderColor: palette.honey,
    borderWidth: 1,
    backgroundColor: "#FAE9C4",
    backgroundImage: "linear-gradient(140deg, #FEF6E2 0%, #F8E0A8 100%)",
  },
  heroText: { flex: 1, gap: 5 },
  eyebrow: {
    ...typography.label,
    color: "#7A4E08",
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  boardName: { ...typography.heading, fontSize: 26, color: colors.text },
  detail: { ...typography.caption, color: colors.textMuted },
  section: { gap: 10 },
  sectionHeading: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    flexWrap: "wrap",
    gap: 4,
  },
  sectionTitle: {
    ...typography.label,
    color: colors.textMuted,
    fontSize: 12,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  count: { ...typography.label, color: colors.textMuted, fontSize: 12 },
  grid: { flexDirection: "row", flexWrap: "wrap", rowGap: 10 },
  item: {
    alignItems: "center",
    gap: 2,
    paddingVertical: 3,
    paddingHorizontal: 2,
    minHeight: 44,
  },
  preview: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.background,
    marginBottom: 2,
  },
  selected: { borderColor: "#1F7FD6" },
  badge: {
    position: "absolute",
    right: -3,
    bottom: -4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: palette.walnut,
    borderWidth: 1.5,
    borderColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  shackle: {
    width: 6,
    height: 5,
    borderWidth: 1.25,
    borderColor: palette.maple,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
    borderBottomWidth: 0,
  },
  lockBody: {
    width: 9,
    height: 6,
    borderRadius: 1,
    backgroundColor: palette.maple,
  },
  name: {
    ...typography.label,
    fontSize: 12,
    color: colors.text,
    textAlign: "center",
  },
  muted: { color: colors.textMuted },
  currentName: { color: "#155B9B" },
  caption: {
    ...typography.caption,
    fontSize: 11,
    color: colors.textMuted,
    textAlign: "center",
  },
  next: {
    backgroundColor: colors.surface,
    padding: 16,
    gap: 8,
    borderRadius: 20,
  },
  nextTitle: { ...typography.label, color: colors.text },
  track: {
    backgroundColor: palette.cream,
    height: 8,
    borderRadius: 4,
    overflow: "hidden",
  },
  fill: { height: "100%", backgroundColor: colors.accent },
  action: { minHeight: 44, justifyContent: "center" },
  hint: { gap: 10 },
  // The answer to a guest's tap: the same prompt, now drawn as a card.
  asked: {
    padding: 14,
    borderRadius: radii.card,
    borderWidth: 2,
    borderColor: palette.honey,
    backgroundColor: colors.surface,
  },
  hintText: { ...typography.body, color: colors.text },
  signIn: {
    minHeight: sizes.primaryButtonMinHeight,
    borderRadius: radii.primaryButton,
    paddingHorizontal: 16,
    paddingVertical: 8,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: palette.walnut,
  },
  signInLabel: {
    ...typography.label,
    color: palette.white,
    textAlign: "center",
  },
  actionLabel: { ...typography.label, color: "#155B9B" },
  status: { gap: 4 },
});
