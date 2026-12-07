import { siteContent } from "@shaxda/i18n";
import { Stack } from "expo-router";
import { CollectionScreen } from "@/features/collection/CollectionScreen";
import { colors } from "@/theme/colors";

export default function CollectionRoute() {
  return (
    <>
      <Stack.Screen
        options={{
          title: siteContent.so.progression.picker.title,
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
          headerShadowVisible: false,
        }}
      />
      <CollectionScreen />
    </>
  );
}
