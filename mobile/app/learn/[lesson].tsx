import { Redirect, useLocalSearchParams } from "expo-router";
import LessonScreen from "@/features/learn/LessonScreen";
import { lessons } from "@/features/learn/lessons";

export default function LessonRoute() {
  const { lesson } = useLocalSearchParams<{ lesson: string | string[] }>();
  if (lesson === "hage")
    return <LessonScreen key="hage" guided initialIndex={0} />;
  const index = lessons.findIndex(({ id }) => id === lesson);
  if (typeof lesson !== "string" || index === -1)
    return <Redirect href="/+not-found" />;
  return <LessonScreen key={lesson} guided={false} initialIndex={index} />;
}
