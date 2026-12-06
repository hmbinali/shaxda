import { Redirect, useLocalSearchParams } from "expo-router";
import { routeTitles } from "../../src/navigation/titles";
import StubScreen from "../../src/ui/StubScreen";

export default function LessonScreen() {
  const { lesson } = useLocalSearchParams<{ lesson: string | string[] }>();
  if (typeof lesson !== "string" || !lesson.trim() || lesson.includes("/")) {
    return <Redirect href="/+not-found" />;
  }

  return <StubScreen title={routeTitles["learn/[lesson]"]} lane="L2" />;
}
