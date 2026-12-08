// Every visual piece of the tutorial lives here, so the app redesign can
// re-skin the tutorial in this one file. Behaviour lives in the screens.
import { BOARD_VIEWBOX_SIZE, PIECE_RADIUS, POINT_COORDS } from "@shaxda/board";
import type { GameState, PlayerId, PointId } from "@shaxda/game-engine";
import { learnOnboarding } from "@shaxda/i18n/learn-onboarding";
import { useContext, useEffect, useState, type ReactNode } from "react";
import {
  AccessibilityInfo,
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";
import { useReducedMotion } from "@/feel/useReducedMotion";
import { colors, palette } from "@/theme/colors";
import { radii, sizes, spacing } from "@/theme/layout";
import { typography } from "@/theme/typography";
import { stonesOnBoard } from "./coach";

const ui = learnOnboarding.ui;

/** Speaks a line to VoiceOver and TalkBack after anything already queued. */
export function speak(text: string) {
  if (AccessibilityInfo.announceForAccessibilityWithOptions)
    AccessibilityInfo.announceForAccessibilityWithOptions(text, {
      queue: true,
    });
  else AccessibilityInfo.announceForAccessibility(text);
}

/** More marks than this mean "anywhere", which the coach line already says. */
const SPOKEN_MARKS = 4;

/** The coach line plus the names of the marked points, for a screen reader. */
export function spokenLine(text: string, marks: readonly PointId[]) {
  return marks.length > 0 && marks.length <= SPOKEN_MARKS
    ? `${text} ${ui.markedPoints.replace("{points}", marks.join(", "))}`
    : text;
}

export function LessonButton({
  title,
  onPress,
  tone = "plain",
  disabled = false,
  testID,
}: {
  title: string;
  onPress: () => void;
  tone?: "primary" | "plain";
  disabled?: boolean;
  testID?: string;
}) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        tone === "primary" && styles.primaryButton,
        (pressed || disabled) && styles.dimmed,
      ]}
      onPress={onPress}
    >
      <Text
        style={[styles.label, tone === "primary" && styles.primaryButtonLabel]}
      >
        {title}
      </Text>
    </Pressable>
  );
}

/**
 * One lesson in the list: its name, a check mark once it is finished, and a
 * chevron, since the row opens a page.
 */
export function LessonRow({
  title,
  done,
  onPress,
  testID,
}: {
  title: string;
  done: boolean;
  onPress: () => void;
  testID: string;
}) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      // The two marks are drawn, so a screen reader gets "finished" in words.
      accessibilityLabel={
        done ? `${title} · ${learnOnboarding.index.done}` : title
      }
      style={({ pressed }) => [
        styles.button,
        styles.row,
        pressed && styles.dimmed,
      ]}
      onPress={onPress}
    >
      <Text style={[styles.label, styles.rowTitle]}>{title}</Text>
      {done ? (
        <View testID={`${testID}-done`} style={styles.check}>
          <View style={styles.checkMark} />
        </View>
      ) : null}
      <View testID={`${testID}-chevron`} style={styles.chevron} />
    </Pressable>
  );
}

/**
 * The coach: a lesson title, one instruction, and a nudge after a miss. A
 * short remark can follow the title. It shares the title's line, so the
 * bubble keeps its height and the board stays where it is.
 */
export function CoachBubble({
  title,
  text,
  nudge,
  remark,
}: {
  title: string;
  text: string;
  nudge?: string | null;
  remark?: string | null;
}) {
  return (
    <View testID="coach" style={styles.coach}>
      <View style={styles.coachHeading}>
        <Text style={styles.coachTitle}>{remark ? `${title} ·` : title}</Text>
        {remark ? (
          <Text testID="coach-remark" style={styles.coachRemark}>
            {remark}
          </Text>
        ) : null}
      </View>
      <Text testID="coach-line" style={styles.coachText}>
        {text}
      </Text>
      {nudge ? (
        <Text testID="coach-nudge" style={styles.coachNudge}>
          {nudge}
        </Text>
      ) : null}
    </View>
  );
}

/**
 * Pulsing rings over the points the learner should tap. It sits above the
 * board and never takes a touch. The names are spoken with the coach line,
 * so the rings are hidden from screen readers.
 */
export function Spotlight({
  points,
  size,
  urgent = false,
}: {
  points: readonly PointId[];
  size: number;
  /** A stronger pulse after a missed tap. */
  urgent?: boolean;
}) {
  const reduced = useReducedMotion();
  const [pulse] = useState(() => new Animated.Value(0));
  const active = points.length > 0 && !reduced;
  useEffect(() => {
    if (!active) return;
    const half = urgent ? 380 : 650;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: half,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: half,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => {
      loop.stop();
      pulse.setValue(0);
    };
  }, [active, urgent, pulse]);
  const scale = size / BOARD_VIEWBOX_SIZE;
  const radius = (PIECE_RADIUS + 1.6) * scale;
  return (
    <View
      pointerEvents="none"
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      style={StyleSheet.absoluteFill}
    >
      {points.map((point) => {
        const { x, y } = POINT_COORDS[point];
        return (
          <Animated.View
            key={point}
            testID={`spotlight-${point}`}
            style={[
              styles.ring,
              {
                left: x * scale - radius,
                top: y * scale - radius,
                width: 2 * radius,
                height: 2 * radius,
                borderRadius: radius,
                borderWidth: urgent ? 4 : 3,
                opacity: reduced
                  ? 1
                  : pulse.interpolate({
                      inputRange: [0, 1],
                      outputRange: [1, 0.45],
                    }),
                transform: [
                  {
                    scale: reduced
                      ? 1
                      : pulse.interpolate({
                          inputRange: [0, 1],
                          outputRange: [1, 1.2],
                        }),
                  },
                ],
              },
            ]}
          />
        );
      })}
    </View>
  );
}

/** One segment per lesson of the guide, and the way to skip the current one. */
export function LessonProgress({
  ids,
  current,
  done,
  onSkip,
}: {
  ids: readonly string[];
  current: number;
  done: ReadonlySet<string>;
  onSkip: () => void;
}) {
  const label = ui.progress
    .replace("{current}", String(current + 1))
    .replace("{total}", String(ids.length));
  return (
    <View style={styles.progressRow}>
      <View
        testID="lesson-progress"
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={label}
        accessibilityValue={{ min: 1, max: ids.length, now: current + 1 }}
        style={styles.segments}
      >
        {ids.map((id, index) => (
          <View
            key={id}
            style={[
              styles.segment,
              (done.has(id) || index < current) && styles.segmentDone,
              index === current && styles.segmentCurrent,
            ]}
          />
        ))}
      </View>
      <Pressable
        testID="lesson-skip"
        accessibilityRole="button"
        hitSlop={8}
        style={styles.skip}
        onPress={onSkip}
      >
        <Text style={styles.skipLabel}>{ui.skip}</Text>
      </Pressable>
    </View>
  );
}

/** One seat: its stone colour, its name, and its stone counts. */
export function SideChip({
  state,
  player,
  name,
  acting,
}: {
  state: GameState;
  player: PlayerId;
  name: string;
  acting: boolean;
}) {
  const inHand = state.players[player].inHand;
  const counts =
    `${ui.onBoard} ${stonesOnBoard(state, player)}` +
    (inHand > 0 ? ` · ${ui.inHand} ${inHand}` : "");
  return (
    <View
      testID={`side-${player}`}
      accessible
      accessibilityLabel={`${name}. ${counts}`}
      style={styles.side}
    >
      <View
        style={[
          styles.sideStone,
          {
            backgroundColor:
              player === "A" ? colors.pieceDark : colors.pieceLight,
          },
          acting && styles.sideStoneActing,
        ]}
      />
      <Text style={[styles.label, acting && styles.sideActing]}>{name}</Text>
      <Text style={styles.sideCounts}>{counts}</Text>
    </View>
  );
}

/**
 * The page every lesson uses: an optional header, the coach, the board with
 * its two seats, and a footer that stays on screen.
 */
export function Stage({
  header,
  coach,
  top,
  board,
  bottom,
  footer,
}: {
  header?: ReactNode;
  coach: ReactNode;
  top: ReactNode;
  board: ReactNode;
  bottom: ReactNode;
  footer?: ReactNode;
}) {
  const inset = useContext(SafeAreaInsetsContext)?.bottom ?? 0;
  return (
    <View style={styles.page}>
      {/* iOS draws the navigation header over the page. "automatic" keeps
          the lesson below it, as on every other pushed screen. */}
      <ScrollView
        style={styles.page}
        contentContainerStyle={styles.stage}
        contentInsetAdjustmentBehavior="automatic"
      >
        {header}
        {coach}
        <View style={styles.boardColumn}>
          {top}
          {board}
          {bottom}
        </View>
      </ScrollView>
      <View
        style={[
          styles.footer,
          {
            paddingBottom: spacing[12] + inset,
            // Room for the primary button, so the page above keeps its
            // height when the button appears.
            minHeight:
              spacing[8] + sizes.primaryButtonMinHeight + spacing[12] + inset,
          },
        ]}
        testID="lesson-footer"
      >
        {footer}
      </View>
    </View>
  );
}

export const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  content: {
    width: "100%",
    maxWidth: 620,
    alignSelf: "center",
    padding: spacing[16],
    gap: spacing[12],
  },
  stage: {
    width: "100%",
    maxWidth: 620,
    alignSelf: "center",
    paddingHorizontal: spacing[16],
    paddingTop: spacing[8],
    paddingBottom: spacing[8],
    gap: spacing[10],
  },
  boardColumn: { alignSelf: "center", gap: spacing[6] },
  card: {
    gap: spacing[10],
    padding: spacing[16],
    backgroundColor: colors.surface,
    borderRadius: radii.tabIndicator,
  },
  heading: { ...typography.heading, color: colors.text },
  body: { ...typography.body, color: colors.text },
  muted: { ...typography.body, color: colors.textMuted },
  label: { ...typography.label, color: colors.text },
  button: {
    // Cream stays visible on both the white card and the paper page.
    backgroundColor: palette.cream,
    minHeight: 48,
    borderRadius: radii.tabIndicator,
    justifyContent: "center",
    paddingHorizontal: spacing[16],
  },
  primaryButton: {
    backgroundColor: palette.walnut,
    minHeight: sizes.primaryButtonMinHeight,
    borderRadius: radii.primaryButton,
    alignItems: "center",
  },
  primaryButtonLabel: { color: palette.white, fontSize: 15 },
  dimmed: { opacity: 0.6 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[10],
    // Room for a name that wraps at a large text size.
    paddingVertical: spacing[10],
  },
  rowTitle: { flex: 1 },
  // The same colour as a finished segment of the progress bar.
  check: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.accent,
  },
  // A tick: the right and bottom edges of a turned box. No icon font needed.
  checkMark: {
    width: 6,
    height: 11,
    marginTop: -2,
    borderRightWidth: 2,
    borderBottomWidth: 2,
    borderColor: colors.text,
    transform: [{ rotate: "45deg" }],
  },
  // A chevron: the top and right edges of a turned box.
  chevron: {
    width: 8,
    height: 8,
    marginRight: spacing[4],
    borderTopWidth: 2,
    borderRightWidth: 2,
    borderColor: colors.textMuted,
    transform: [{ rotate: "45deg" }],
  },
  coach: {
    // Room for the title and three lines, or two lines and a nudge, so the
    // board does not move when the coach says more.
    minHeight: 124,
    gap: spacing[4],
    padding: spacing[14],
    backgroundColor: colors.surface,
    borderRadius: radii.tabIndicator,
  },
  coachHeading: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: spacing[4],
  },
  coachTitle: { ...typography.label, color: colors.textMuted },
  // Darker than the title beside it, so it is read.
  coachRemark: { ...typography.label, color: colors.text },
  coachText: {
    ...typography.body,
    fontSize: 17,
    lineHeight: 24,
    color: colors.text,
  },
  coachNudge: { ...typography.label, color: colors.danger },
  ring: {
    position: "absolute",
    borderColor: colors.selected,
  },
  progressRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[12],
  },
  segments: { flex: 1, flexDirection: "row", gap: spacing[4] },
  segment: {
    flex: 1,
    height: sizes.progressHeight,
    borderRadius: radii.progress,
    backgroundColor: palette.cream,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.umber,
  },
  segmentDone: { backgroundColor: colors.accent, borderColor: colors.accent },
  segmentCurrent: { borderColor: colors.text, borderWidth: 2 },
  skip: { minHeight: 44, justifyContent: "center" },
  skipLabel: { ...typography.label, color: colors.textMuted },
  side: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[8],
    minHeight: 24,
  },
  sideStone: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.walnut,
  },
  sideStoneActing: { borderWidth: 2, borderColor: colors.danger },
  sideActing: { color: colors.danger },
  sideCounts: { ...typography.caption, color: colors.textMuted },
  footer: {
    width: "100%",
    maxWidth: 620,
    alignSelf: "center",
    paddingHorizontal: spacing[16],
    paddingTop: spacing[8],
    gap: spacing[8],
  },
});
