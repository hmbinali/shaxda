import { initializeAuth } from "@/auth/session";
import { configureQuickMatchSession } from "@/features/quickmatch/runtime";
import { RecordsSession } from "@/navigation/RecordsSession";
import { getAuthTokenSource, setAuthTokenSource } from "@/net/session";
import { Stack } from "expo-router";
import { routeTitles } from "../src/navigation/titles";
import { useShaxdaFonts } from "../src/theme";

// Restore the stored bearer before any network client or screen asks for it.
initializeAuth(setAuthTokenSource);
configureQuickMatchSession(getAuthTokenSource);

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
