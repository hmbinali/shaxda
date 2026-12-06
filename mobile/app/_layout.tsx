import { RecordsSession } from "@/navigation/RecordsSession";
import { Stack } from "expo-router";
import { routeTitles } from "../src/navigation/titles";
import { useShaxdaFonts } from "../src/theme";

export default function RootLayout() {
  const [fontsLoaded, fontError] = useShaxdaFonts();
  if (!fontsLoaded && !fontError) return null;

  return (
    <RecordsSession>
      <Stack screenOptions={{ headerBackButtonDisplayMode: "minimal" }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        {Object.entries(routeTitles).map(([name, title]) => (
          <Stack.Screen key={name} name={name} options={{ title }} />
        ))}
      </Stack>
    </RecordsSession>
  );
}
