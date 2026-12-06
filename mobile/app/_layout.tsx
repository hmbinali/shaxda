import { Stack } from "expo-router";
import { routeTitles } from "../src/navigation/titles";
import { useShaxdaFonts } from "../src/theme";

export default function RootLayout() {
  const [fontsLoaded, fontError] = useShaxdaFonts();
  if (!fontsLoaded && !fontError) return null;

  return (
    <Stack screenOptions={{ headerBackButtonDisplayMode: "minimal" }}>
      {/* The smoke game keeps its full-screen layout. */}
      <Stack.Screen
        name="index"
        options={{ headerShown: false, title: "Shaxda" }} // TODO(translation-review)
      />
      {Object.entries(routeTitles).map(([name, title]) => (
        <Stack.Screen key={name} name={name} options={{ title }} />
      ))}
    </Stack>
  );
}
