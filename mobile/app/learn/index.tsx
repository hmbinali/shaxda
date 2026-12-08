import { learnOnboarding } from "@shaxda/i18n/learn-onboarding";
import { BottomInset } from "@/features/BottomInset";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import {
  extraBeats,
  guideIds,
  lessonTitles,
} from "@/features/learn/curriculum";
import { LessonButton, styles } from "@/features/learn/learnUi";
import {
  guideProgress,
  type GuideProgress,
} from "@/features/learn/progress";

const copy = learnOnboarding.index;

export default function LearnScreen() {
  const router = useRouter();
  const [progress, setProgress] = useState<GuideProgress | null>(null);
  useFocusEffect(
    useCallback(() => {
      let active = true;
      void guideProgress().then((next) => {
        if (active) setProgress(next);
      });
      return () => {
        active = false;
      };
    }, []),
  );
  const done = progress?.done ?? new Set<string>();
  const open = (lesson: string) =>
    router.push({ pathname: "/learn/[lesson]", params: { lesson } });
  const row = (id: string, index?: number) => {
    const title = lessonTitles[id] ?? id;
    const numbered = index === undefined ? title : `${index + 1}. ${title}`;
    return (
      <LessonButton
        key={id}
        testID={`lesson-${id}`}
        title={done.has(id) ? `${numbered} · ${copy.done}` : numbered}
        onPress={() => open(id)}
      />
    );
  };
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={styles.page}
      contentContainerStyle={styles.content}
    >
      <Text style={styles.body}>{copy.intro}</Text>
      <LessonButton
        testID="learn-start"
        tone="primary"
        title={
          progress?.complete
            ? copy.restart
            : progress?.started
              ? copy.resume
              : copy.start
        }
        onPress={() => router.push("/learn/hage")}
      />
      <Text accessibilityRole="header" style={styles.heading}>
        {copy.pathHeading}
      </Text>
      {guideIds.map((id, index) => row(id, index))}
      <Text accessibilityRole="header" style={styles.heading}>
        {copy.moreHeading}
      </Text>
      <Text style={styles.muted}>{copy.moreIntro}</Text>
      {extraBeats.map(({ id }) => row(id))}
      <View style={styles.card}>
        <Text style={styles.label}>{copy.drawTitle}</Text>
        <Text style={styles.body}>{copy.drawBody}</Text>
      </View>
      <BottomInset />
    </ScrollView>
  );
}
