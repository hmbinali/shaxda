import { messages } from "@shaxda/i18n";
import { learnOnboarding } from "@shaxda/i18n/learn-onboarding";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert } from "react-native";
import { FIRST_GAME_ID, findBeat, guideIds, lessonTitles } from "./curriculum";
import { FirstGame } from "./FirstGame";
import { LessonBeat } from "./LessonBeat";
import { LessonProgress } from "./learnUi";
import { completeLesson, finishGuide, guideProgress } from "./progress";

const ui = learnOnboarding.ui;
const { cancel } = messages.so.localGame.tabletop;

/** One lesson opened by itself from the list on /learn. */
export function SingleLesson({ id }: { id: string }) {
  const router = useRouter();
  const leave = () => router.replace("/learn");
  const beat = findBeat(id);
  if (!beat)
    return (
      <FirstGame
        onFinished={() => void completeLesson(FIRST_GAME_ID, true)}
        onExit={leave}
      />
    );
  return (
    <LessonBeat
      beat={beat}
      nextLabel={ui.finish}
      onDone={() => void completeLesson(id, false)}
      onNext={leave}
    />
  );
}

/** The guided run: every lesson in order, from the first one not yet done. */
export function GuidedRun() {
  const router = useRouter();
  const [index, setIndex] = useState<number | null>(null);
  const [done, setDone] = useState<ReadonlySet<string>>(new Set());
  // True once this sitting has moved on from one lesson to the next.
  const [arrived, setArrived] = useState(false);
  useEffect(() => {
    let active = true;
    void guideProgress().then((progress) => {
      if (!active) return;
      // A finished guide is replayed from the start with an empty bar.
      setDone(progress.complete ? new Set() : progress.done);
      setIndex(progress.next);
    });
    return () => {
      active = false;
    };
  }, []);
  if (index === null) return <ActivityIndicator />;

  const id = guideIds[index] ?? FIRST_GAME_ID;
  const leave = () => router.replace("/learn");
  const markDone = (finishedGuide: boolean) => {
    setDone((ids) => new Set(ids).add(id));
    void completeLesson(id, finishedGuide);
  };
  const forward = () => {
    setArrived(true);
    setIndex(index + 1);
  };
  const last = id === FIRST_GAME_ID;
  const skip = () => {
    if (!last) return forward();
    // Skipping the last lesson still ends the first-launch offer.
    void finishGuide();
    leave();
  };
  const header = (
    <LessonProgress
      ids={guideIds}
      current={index}
      done={done}
      onSkip={() => {
        // A finished lesson loses nothing by being left.
        if (done.has(id)) return skip();
        // Skipping leaves the lesson undone, and on the last one it closes
        // the guide, so the learner is told what goes and asked once.
        const { title, body } = last ? ui.skipGame : ui.skipStep;
        Alert.alert(title, body.replace("{step}", lessonTitles[id] ?? id), [
          { text: cancel, style: "cancel" },
          { text: ui.skip, onPress: skip },
        ]);
      }}
    />
  );
  const beat = findBeat(id);
  if (!beat)
    return (
      <FirstGame
        header={header}
        onFinished={() => markDone(true)}
        onExit={leave}
      />
    );
  return (
    <LessonBeat
      key={id}
      beat={beat}
      header={header}
      // Each lesson has its own position. Coming from another lesson, the
      // stones change under the learner's eyes, so the coach says so.
      opening={arrived ? ui.newPosition : undefined}
      nextLabel={ui.next}
      onDone={() => markDone(false)}
      onNext={forward}
    />
  );
}
