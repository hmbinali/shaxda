import type { PointInteractionInvalidReason } from "@shaxda/board";
import { getActingPlayer } from "@shaxda/game-engine";
import { messages } from "@shaxda/i18n";
import { learnOnboarding } from "@shaxda/i18n/learn-onboarding";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useWindowDimensions } from "react-native";
import { haptic } from "@/feel";
import { BoardWithTrays } from "@/features/local/BoardWithTrays";
import { advance, type Position } from "@/features/local/position";
import {
  LEARNER,
  OPPONENT,
  acceptedActions,
  markedPoints,
  opponentReply,
  ringedPoints,
  type Beat,
  type PlayAction,
} from "./lessonEngine";
import {
  CoachBubble,
  LessonButton,
  SideChip,
  Spotlight,
  Stage,
  speak,
  spokenLine,
} from "./learnUi";
import { useGuidedSelection } from "./useGuidedSelection";

const ui = learnOnboarding.ui;

/** How long the opponent waits before it answers, so the learner sees it act. */
export const REPLY_DELAY_MS = 700;

/**
 * The board's side. The header, progress bar, coach, seats, trays and footer
 * need about 530 pt, so on a normal phone a lesson fits one screen and the
 * board never scrolls away from the coach.
 */
export function boardSize(width: number, height: number) {
  return Math.min(588, width - 32, Math.max(260, height - 530));
}

/** Runs one scripted lesson: the learner's steps and the opponent's replies. */
export function LessonBeat({
  beat,
  header,
  opening,
  nextLabel,
  onDone,
  onNext,
}: {
  beat: Beat;
  header?: ReactNode;
  /**
   * A remark about the position the lesson opens on, shown and spoken until
   * the first action changes the board.
   */
  opening?: string;
  /** The button shown once the lesson is finished. */
  nextLabel: string;
  /** Called once, when the last step is finished. */
  onDone: () => void;
  onNext: () => void;
}) {
  const [position, setPosition] = useState<Position>({
    state: beat.initial,
    lastAction: null,
  });
  const [stepIndex, setStepIndex] = useState(0);
  const [misses, setMisses] = useState(0);
  const [shakes, setShakes] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const { state } = position;
  const step = beat.steps[stepIndex];
  const done = step === undefined;
  const { width, height } = useWindowDimensions();
  const size = boardSize(width, height);

  const accepted = useMemo(
    () => (step?.kind === "do" ? acceptedActions(step, state) : []),
    [step, state],
  );

  const finished = useRef(onDone);
  useEffect(() => {
    finished.current = onDone;
  }, [onDone]);
  useEffect(() => {
    if (done) finished.current();
  }, [done]);

  // The opponent answers by itself after a short pause.
  useEffect(() => {
    if (step?.kind !== "reply") return;
    const timer = setTimeout(() => {
      setPosition((current) =>
        advance(current, opponentReply(step, current.state)),
      );
      setStepIndex((index) => index + 1);
    }, REPLY_DELAY_MS);
    return () => clearTimeout(timer);
  }, [step]);

  // Two quick taps can both arrive before the next render. Only the first
  // one belongs to this step.
  const acted = useRef<Position | null>(null);
  const onAction = useCallback(
    (action: PlayAction) => {
      if (acted.current === position) return;
      const next = advance(position, action);
      if (next === position) return;
      acted.current = position;
      setPosition(next);
      setStepIndex((index) => index + 1);
      setMisses(0);
      setMessage(null);
    },
    [position],
  );
  const showMarks =
    step?.kind === "do" &&
    (step.mark === "always" || (step.mark === "afterMiss" && misses > 0));
  const miss = useCallback(
    (text: string) => {
      setMisses((count) => count + 1);
      setMessage(text);
      // The marks appear with the first miss on an "afterMiss" step.
      const willMark = step?.kind === "do" && step.mark !== "never";
      speak(spokenLine(text, willMark ? markedPoints(accepted, null) : []));
    },
    [accepted, step],
  );
  const onOffScript = useCallback(() => {
    if (step?.kind !== "do") return;
    // Legal under the rules, so no "invalid" shake: only a light tick.
    void haptic("select");
    miss(step.nudge);
  }, [miss, step]);
  const onInvalid = useCallback(
    (reason: PointInteractionInvalidReason) => {
      if (step?.kind !== "do") return;
      setShakes((count) => count + 1);
      // A narrowed step says what it wants; a free step says the rule.
      miss(step.accepts ? step.nudge : messages.so.localGame.invalid[reason]);
    },
    [miss, step],
  );
  const selection = useGuidedSelection(state, {
    accepted,
    enabled: step?.kind === "do",
    onAction,
    onOffScript,
    onInvalid,
  });

  const marks = showMarks
    ? ringedPoints(step, accepted, selection.selected)
    : [];
  const text = done ? beat.done : step.kind === "do" ? step.text : ui.waiting;
  // The remark is about the opening position, so it goes with the first move.
  const remark = position.lastAction === null && opening ? opening : null;
  // Speak each new instruction, with the marked points a reader cannot see.
  // Suggested rings are not read out: they are examples, not the only points.
  const spoken = spokenLine(
    remark ? `${remark} ${text}` : text,
    showMarks ? markedPoints(accepted, null) : [],
  );
  const lastSpoken = useRef<string | null>(null);
  useEffect(() => {
    if (text === ui.waiting || lastSpoken.current === text) return;
    lastSpoken.current = text;
    speak(spoken);
  }, [text, spoken]);

  // A finished lesson waits for nobody.
  const acting =
    done || state.phase === "gameOver" ? null : getActingPlayer(state);
  return (
    <Stage
      header={header}
      coach={
        <CoachBubble
          title={beat.title}
          remark={remark}
          text={text}
          nudge={message}
        />
      }
      top={
        <SideChip
          state={state}
          player={OPPONENT}
          name={ui.opponent}
          acting={acting === OPPONENT}
        />
      }
      board={
        <BoardWithTrays
          state={state}
          selected={selection.selected}
          interactive={step?.kind === "do"}
          onPointPress={selection.onPointPress}
          onCancelSelection={selection.onCancelSelection}
          invalidNonce={shakes}
          lastAction={position.lastAction}
          jareContext={beat.jareContext}
          size={size}
          overlay={<Spotlight points={marks} size={size} urgent={misses > 0} />}
        />
      }
      bottom={
        <SideChip
          state={state}
          player={LEARNER}
          name={ui.you}
          acting={acting === LEARNER}
        />
      }
      footer={
        done ? (
          <LessonButton
            testID="lesson-next"
            tone="primary"
            title={nextLabel}
            onPress={onNext}
          />
        ) : null
      }
    />
  );
}
