import {
  createInitialState,
  getActingPlayer,
  type GameAction,
  type GameState,
} from "@shaxda/game-engine";
import type { PointInteractionInvalidReason } from "@shaxda/board";
import { messages } from "@shaxda/i18n";
import { learnOnboarding } from "@shaxda/i18n/learn-onboarding";
import { useRouter } from "expo-router";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { ActivityIndicator, useWindowDimensions } from "react-native";
import { BoardWithTrays } from "@/features/local/BoardWithTrays";
import { advance, type Position } from "@/features/local/position";
import { coachTip, eventLine, hintAction } from "./coach";
import { FIRST_GAME_ID } from "./curriculum";
import { REPLY_DELAY_MS, boardSize } from "./LessonBeat";
import {
  LEARNER,
  OPPONENT,
  markedPoints,
  playable,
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
import { loadFirstGame, saveFirstGame } from "./progress";
import { scheduleSparringMove } from "./sparring";
import { useGuidedSelection } from "./useGuidedSelection";

const { ui, game: copy, beats } = learnOnboarding;

/** How many times the coach marks a move by itself before it only says it. */
export const AUTO_MARKS = 3;

interface Turn extends Position {
  /** What the last action changed, when the learner should be told. */
  event: string | null;
  /** Actions the coach marks without being asked. */
  marks: readonly PlayAction[];
  /** How many positions the coach has marked by itself so far. */
  marksUsed: number;
}

/** The coach marks its first few suggestions, then leaves it to the hint. */
function autoMarks(
  state: GameState,
  marksUsed: number,
): Pick<Turn, "marks" | "marksUsed"> {
  const { actions } = coachTip(state);
  return actions.length === 0 || marksUsed >= AUTO_MARKS
    ? { marks: [], marksUsed }
    : { marks: actions, marksUsed: marksUsed + 1 };
}

/** The learner's first full game, with a coach line and a hint button. */
export function FirstGame({
  header,
  onFinished,
  onExit,
}: {
  header?: ReactNode;
  /** Called once when the game ends, whatever the result. */
  onFinished: () => void;
  /** Leaves the tutorial after a finished game. */
  onExit: () => void;
}) {
  const [saved, setSaved] = useState<GameState | null | undefined>(undefined);
  const [game, setGame] = useState(0);
  useEffect(() => {
    let active = true;
    void loadFirstGame().then((state) => {
      if (active) setSaved(state);
    });
    return () => {
      active = false;
    };
  }, []);
  if (saved === undefined) return <ActivityIndicator />;
  return (
    <CoachedGame
      key={game}
      initial={game === 0 && saved ? saved : createInitialState(LEARNER)}
      header={header}
      onFinished={onFinished}
      onExit={onExit}
      onAgain={() => setGame((count) => count + 1)}
    />
  );
}

function CoachedGame({
  initial,
  header,
  onFinished,
  onExit,
  onAgain,
}: {
  initial: GameState;
  header?: ReactNode;
  onFinished: () => void;
  onExit: () => void;
  onAgain: () => void;
}) {
  const router = useRouter();
  const [turn, setTurn] = useState<Turn>(() => ({
    state: initial,
    lastAction: null,
    event: null,
    ...autoMarks(initial, 0),
  }));
  const [hint, setHint] = useState<{
    state: GameState;
    action: PlayAction;
  } | null>(null);
  const current = useRef(turn);
  const { state } = turn;
  const over = state.phase === "gameOver";
  const acting = over ? null : getActingPlayer(state);
  const { width, height } = useWindowDimensions();
  const size = boardSize(width, height);

  const play = useCallback(
    (action: GameAction) => {
      // A late reply or a double tap may belong to an earlier position.
      if (current.current !== turn) return;
      const next = advance(turn, action);
      if (next === turn) return;
      const committed: Turn = {
        ...next,
        event: eventLine(turn.state, action, next.state),
        ...autoMarks(next.state, turn.marksUsed),
      };
      current.current = committed;
      setTurn(committed);
      void saveFirstGame(next.state);
    },
    [turn],
  );

  // The training partner plays its own turns.
  const [seed] = useState(() => Math.floor(Math.random() * 2 ** 32));
  useEffect(() => {
    if (acting !== OPPONENT) return;
    const turnSeed = (seed + (turn.lastAction?.nonce ?? 0) * 2654435761) >>> 0;
    return scheduleSparringMove(state, turnSeed, play, REPLY_DELAY_MS);
  }, [acting, state, seed, play, turn.lastAction?.nonce]);

  const finished = useRef(onFinished);
  useEffect(() => {
    finished.current = onFinished;
  }, [onFinished]);
  useEffect(() => {
    if (over) finished.current();
  }, [over]);

  // The whole game is free: every legal action is accepted. A tap the rules
  // forbid shakes the board and shows the game's own reason under the coach.
  const accepted = useMemo(() => playable(state, LEARNER), [state]);
  const [refusal, setRefusal] = useState<{
    state: GameState;
    count: number;
    text: string;
  } | null>(null);
  const onInvalid = useCallback(
    (reason: PointInteractionInvalidReason) => {
      const text = messages.so.localGame.invalid[reason];
      setRefusal((last) => ({ state, count: (last?.count ?? 0) + 1, text }));
      speak(text);
    },
    [state],
  );
  const selection = useGuidedSelection(state, {
    accepted,
    enabled: acting === LEARNER,
    onAction: play,
    onOffScript: () => {},
    onInvalid,
  });
  const asked = hint?.state === state ? hint.action : null;
  const marked = asked ? [asked] : turn.marks;
  const marks =
    acting === LEARNER ? markedPoints(marked, selection.selected) : [];

  const tip = coachTip(state);
  // A draw right after the board fills is rare and surprising, so the
  // coach adds the game's own reason for it.
  const drawReason =
    state.endReason === "bothBlocked" ||
    state.endReason === "forcedJareSpaceMaking"
      ? messages.so.localGame.result.reasons[state.endReason]
      : null;
  const text = over
    ? state.winner === LEARNER
      ? copy.won
      : state.winner === null
        ? [copy.draw, drawReason].filter(Boolean).join(" ")
        : copy.lost
    : [turn.event, tip.text].filter(Boolean).join(" ");
  const spoken = spokenLine(text, markedPoints(marked, null));
  const lastSpoken = useRef<string | null>(null);
  useEffect(() => {
    if (tip.kind === "waiting" || lastSpoken.current === spoken) return;
    lastSpoken.current = spoken;
    speak(spoken);
  }, [spoken, tip.kind]);

  function showHint() {
    const action = hintAction(state);
    if (!action) return;
    setHint({ state, action });
    speak(spokenLine(tip.text, markedPoints([action], selection.selected)));
  }

  const won = over && state.winner === LEARNER;
  return (
    <Stage
      header={header}
      coach={
        <CoachBubble
          title={beats[FIRST_GAME_ID].title}
          text={text}
          nudge={refusal?.state === state ? refusal.text : null}
        />
      }
      top={
        <SideChip
          state={state}
          player={OPPONENT}
          name={ui.trainer}
          acting={acting === OPPONENT}
        />
      }
      board={
        <BoardWithTrays
          state={state}
          lastAction={turn.lastAction}
          // The learner's own result decides the closing cue.
          viewer={LEARNER}
          interactive={acting === LEARNER}
          selected={selection.selected}
          onPointPress={selection.onPointPress}
          onCancelSelection={selection.onCancelSelection}
          invalidNonce={refusal?.count ?? 0}
          size={size}
          overlay={<Spotlight points={marks} size={size} />}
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
        !over ? (
          <LessonButton
            testID="lesson-hint"
            title={ui.hint}
            disabled={acting !== LEARNER}
            onPress={showHint}
          />
        ) : won ? (
          <>
            <LessonButton
              testID="lesson-play-computer"
              tone="primary"
              title={copy.playComputer}
              onPress={() => router.replace("/local/ai")}
            />
            <LessonButton
              testID="lesson-more-rules"
              title={copy.moreRules}
              onPress={onExit}
            />
          </>
        ) : (
          <>
            <LessonButton
              testID="lesson-again"
              tone="primary"
              title={ui.again}
              onPress={onAgain}
            />
            <LessonButton
              testID="lesson-finish"
              title={ui.finish}
              onPress={onExit}
            />
          </>
        )
      }
    />
  );
}
