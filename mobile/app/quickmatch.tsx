import { Stack } from "expo-router";
import { quickMatch } from "@shaxda/i18n/quick-match";
import SearchScreen from "@/features/quickmatch/SearchScreen";

export default function QuickMatchRoute() {
  return (
    <>
      <Stack.Screen options={{ title: quickMatch.title }} />
      <SearchScreen />
    </>
  );
}
