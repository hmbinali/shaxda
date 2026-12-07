import {
  encodeAction,
  type GameAction,
  type PointId,
} from "@shaxda/game-engine";
import { learnContentSo, messages, siteContent } from "@shaxda/i18n";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  AccessibilityInfo,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { useBoardSelection } from "@/board";
import { advance, type Position } from "@/features/local/position";
import { PlayerRail } from "@/features/local/PlayerRail";
import { BoardWithTrays } from "@/features/local/BoardWithTrays";
import { colors } from "@/theme/colors";
import { actionInstructions, lessons, type GuidedLesson } from "./lessons";
import { completeLesson } from "./progress";
import { LessonButton, styles } from "./learnUi";

const copy = messages.so.localGame;
// TODO(translation-review): Check the composed Somali action and point hints.
const directions = ["↖", "↑", "↗", "→", "↘", "↓", "↙", "←"];

// Pair the point name with its ring and direction so a beginner can locate
// a tap on the unlabelled board. This key never handles taps or game state.
function PointHint({ point }: { point: PointId }) {
  return (
    <View
      accessible={false}
      style={{
        width: 32,
        height: 32,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {["O", "M", "I"].map((ring, i) => (
        <View
          key={ring}
          style={{
            position: "absolute",
            width: 32 - 10 * i,
            height: 32 - 10 * i,
            borderWidth: ring === point[0] ? 3 : 1,
            borderColor: ring === point[0] ? colors.text : colors.textMuted,
          }}
        />
      ))}
    </View>
  );
}

function retryHintFor(action: GuidedLesson["actions"][number]) {
  const points =
    action.type === "move" ? `${action.from} → ${action.to}` : action.point;
  // TODO(translation-review): Review the spoken retry instruction and board coordinates.
  return `${messages.so.onlineGame.identity.retry}. ${actionInstructions[action.type]} (${points}).`;
}

function Exercise({
  lesson,
  nextTitle,
  next,
  onComplete,
}: {
  lesson: GuidedLesson;
  nextTitle: string;
  next: () => void;
  onComplete: () => void;
}) {
  const [position, setPosition] = useState<Position>({
    state: lesson.initial,
    lastAction: null,
  });
  const [misses, setMisses] = useState(0);
  const [showRetry, setShowRetry] = useState(false);
  const step = position.lastAction?.nonce ?? 0;
  const annotation = lesson.jareAnnotation;
  const expected = lesson.actions[step];
  const retryHint = expected && retryHintFor(expected);
  const { width, height } = useWindowDimensions();
  const size = Math.min(588, width - 32, height * 0.6);
  function rejectAttempt() {
    if (!retryHint) return;
    setMisses((n) => n + 1);
    setShowRetry(true);
    AccessibilityInfo.announceForAccessibility(retryHint);
  }
  function onAction(action: GameAction) {
    if (!expected) return;
    if (
      expected.player !== action.player ||
      encodeAction(expected) !== encodeAction(action)
    ) {
      rejectAttempt();
      return;
    }
    const nextPosition = advance(position, action);
    if (nextPosition === position) return;
    setShowRetry(false);
    setPosition(nextPosition);
    if (step + 1 === lesson.actions.length) onComplete();
  }
  const selection = useBoardSelection(position.state, {
    enabled: !!expected,
    onAction,
  });
  const target =
    expected?.type === "move"
      ? selection.selected === expected.from
        ? expected.to
        : expected.from
      : expected?.point;
  function tap(point: PointId) {
    if (point === target || point === selection.selected)
      selection.onPointPress(point);
    else rejectAttempt();
  }
  const instruction =
    expected?.type === "move" &&
    position.state.currentPlayer !== expected.player
      ? copy.tabletop.instructions.makeSpace
      : expected && actionInstructions[expected.type];
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={styles.page}
      contentContainerStyle={styles.content}
    >
      <Text accessibilityRole="header" style={styles.heading}>
        {lesson.title}
      </Text>
      <Text style={styles.body}>{lesson.explanation}</Text>
      {expected && target && (
        <View style={styles.hint}>
          <PointHint point={target} />
          <View style={styles.hintText}>
            <Text accessibilityLiveRegion="polite" style={styles.label}>
              {copy.playerNames[expected.player]} · {instruction} · {target}{" "}
              {directions[Number(target[1]) - 1]}
            </Text>
            <Text
              aria-hidden={!showRetry}
              style={[styles.label, !showRetry && styles.hiddenHint]}
            >
              {retryHint}
            </Text>
          </View>
        </View>
      )}
      <View style={{ width: size, alignSelf: "center" }}>
        <PlayerRail state={position.state} player="B" />
        <BoardWithTrays
          state={position.state}
          selected={selection.selected}
          interactive={!!expected}
          onPointPress={tap}
          onCancelSelection={selection.onCancelSelection}
          invalidNonce={selection.invalidNonce + misses}
          lastAction={position.lastAction}
          jareContext={
            annotation?.step === step ? annotation.context : undefined
          }
          size={size}
        />
        <PlayerRail state={position.state} player="A" />
      </View>
      {!expected && (
        <>
          <Text accessibilityLiveRegion="polite" style={styles.label}>
            {siteContent.so.adminStats.completed}
          </Text>
          <LessonButton title={nextTitle} onPress={next} />
        </>
      )}
    </ScrollView>
  );
}

export default function LessonScreen({
  guided,
  initialIndex,
}: {
  guided: boolean;
  initialIndex: number;
}) {
  const router = useRouter();
  const [index, setIndex] = useState(initialIndex);
  const lesson = lessons[index];
  const nextLesson = guided ? lessons[index + 1] : undefined;
  return (
    <Exercise
      key={lesson.id}
      lesson={lesson}
      onComplete={() => {
        void completeLesson(lesson.id, guided && nextLesson === undefined);
      }}
      nextTitle={nextLesson?.title ?? learnContentSo.navigationLabel}
      next={() => (nextLesson ? setIndex(index + 1) : router.replace("/learn"))}
    />
  );
}
