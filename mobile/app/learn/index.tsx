import { learnContentSo, siteContent } from "@shaxda/i18n";
import { BottomInset } from "@/features/BottomInset";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ScrollView, Text } from "react-native";
import { LessonButton, styles } from "@/features/learn/learnUi";
import { lessons } from "@/features/learn/lessons";
import { completedLessons } from "@/features/learn/progress";

export default function LearnScreen() {
  const router = useRouter();
  const [completed, setCompleted] = useState(new Set<string>());
  useFocusEffect(
    useCallback(() => {
      let active = true;
      void completedLessons().then((ids) => {
        if (active) setCompleted(ids);
      });
      return () => {
        active = false;
      };
    }, []),
  );
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={styles.page}
      contentContainerStyle={styles.content}
    >
      <Text style={styles.body}>{learnContentSo.description}</Text>
      <LessonButton
        title={learnContentSo.title}
        onPress={() => router.push("/learn/hage")}
      />
      <Text accessibilityRole="header" style={styles.heading}>
        {learnContentSo.navigationLabel}
      </Text>
      {lessons.map((lesson) => (
        <LessonButton
          key={lesson.id}
          title={
            completed.has(lesson.id)
              ? `${lesson.title} · ${siteContent.so.adminStats.completed}`
              : lesson.title
          }
          onPress={() =>
            router.push({
              pathname: "/learn/[lesson]",
              params: { lesson: lesson.id },
            })
          }
        />
      ))}
      <BottomInset />
    </ScrollView>
  );
}
