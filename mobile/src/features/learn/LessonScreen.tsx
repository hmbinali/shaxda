import { learnOnboarding } from "@shaxda/i18n/learn-onboarding";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator } from "react-native";
import { FIRST_GAME_ID, findBeat, guideIds } from "./curriculum";
import { FirstGame } from "./FirstGame";
import { LessonBeat } from "./LessonBeat";
import { LessonProgress } from "./learnUi";
import { completeLesson, finishGuide, guideProgress } from "./progress";

const ui = learnOnboarding.ui;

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
  const header = (
    <LessonProgress
      ids={guideIds}
      current={index}
      done={done}
      onSkip={() => {
        if (id !== FIRST_GAME_ID) return setIndex(index + 1);
        // Skipping the last lesson still ends the first-launch offer.
        void finishGuide();
        leave();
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
      nextLabel={ui.next}
      onDone={() => markDone(false)}
      onNext={() => setIndex(index + 1)}
    />
  );
}
