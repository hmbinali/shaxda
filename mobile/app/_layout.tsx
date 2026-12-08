import { initializeAuth } from "@/auth/session";
import { startEquippedSkin } from "@/features/collection/equippedSkin";
import { configureQuickMatchSession } from "@/features/quickmatch/runtime";
import { getAuthTokenSource, setAuthTokenSource } from "@/net/session";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { routeTitles } from "../src/navigation/titles";
import { useShaxdaFonts } from "../src/theme";

// Restore the stored bearer before any network client or screen asks for it.
initializeAuth(setAuthTokenSource);
startEquippedSkin();
configureQuickMatchSession(getAuthTokenSource);

// A link that starts the app opens its screen over the tabs, so the screen
// has a back button and back leads home.
export const unstable_settings = { anchor: "(tabs)" };

export default function RootLayout() {
  const [fontsLoaded, fontError] = useShaxdaFonts();
  if (!fontsLoaded && !fontError) return null;

  // The app is light-only; Android otherwise draws white icons on the paper page.
  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerBackButtonDisplayMode: "minimal" }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        {Object.entries(routeTitles).map(([name, title]) => (
          <Stack.Screen key={name} name={name} options={{ title }} />
        ))}
      </Stack>
    </>
  );
}
