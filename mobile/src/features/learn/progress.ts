import AsyncStorage from "@react-native-async-storage/async-storage";
import { lessons, type LessonId } from "./lessons";

const prefix = "shaxda:learn:v1:";
const offerKey = prefix + "offered";
const guideKey = prefix + "hage";

export async function shouldOfferTutorial(): Promise<boolean> {
  const flags = await AsyncStorage.multiGet([offerKey, guideKey]).catch(
    () => [],
  );
  return flags.every(([, value]) => value !== "1");
}

export function dismissTutorialOffer(): Promise<void> {
  return AsyncStorage.setItem(offerKey, "1").catch(() => {});
}

export async function completeLesson(
  id: LessonId,
  finishedGuide: boolean,
): Promise<void> {
  const flags: [string, string][] = [[prefix + id, "1"]];
  if (finishedGuide) flags.push([guideKey, "1"]);
  await AsyncStorage.multiSet(flags).catch(() => {});
}

export async function completedLessons(): Promise<Set<string>> {
  const flags = await AsyncStorage.multiGet(
    lessons.map(({ id }) => prefix + id),
  ).catch(() => []);
  return new Set(
    flags
      .filter(([, value]) => value === "1")
      .map(([key]) => key.slice(prefix.length)),
  );
}
