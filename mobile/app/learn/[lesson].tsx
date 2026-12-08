import { Redirect, useLocalSearchParams } from "expo-router";
import { lessonTitles } from "@/features/learn/curriculum";
import { GuidedRun, SingleLesson } from "@/features/learn/LessonScreen";

export default function LessonRoute() {
  const { lesson } = useLocalSearchParams<{ lesson: string | string[] }>();
  if (lesson === "hage") return <GuidedRun key="hage" />;
  if (typeof lesson !== "string" || !Object.hasOwn(lessonTitles, lesson))
    return <Redirect href="/+not-found" />;
  return <SingleLesson key={lesson} id={lesson} />;
}
