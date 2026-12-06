import { View } from "react-native";
import { theme } from "@/theme";
import type { tabTitles } from "./titles";

export function TabIcon({
  name,
  focused,
}: {
  name: keyof typeof tabTitles;
  focused: boolean;
}) {
  const color = focused ? theme.palette.walnut : theme.colors.textMuted;
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={{
        width: 44,
        height: 26,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: theme.radii.tabIndicator,
        backgroundColor: focused ? theme.palette.creamWarm : "transparent",
      }}
    >
      {name === "index" && (
        <View
          style={{
            width: 17,
            height: 17,
            borderWidth: 2,
            borderRadius: 3,
            borderColor: color,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <View
            style={{
              width: 7,
              height: 7,
              borderWidth: 1.5,
              borderColor: color,
            }}
          />
        </View>
      )}
      {name === "leaderboard" && (
        <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 2 }}>
          {[9, 17, 12].map((height) => (
            <View
              key={height}
              style={{
                width: 4,
                height,
                backgroundColor: color,
                borderRadius: 1,
              }}
            />
          ))}
        </View>
      )}
      {name === "account" && (
        <>
          <View
            style={{
              width: 8,
              height: 8,
              borderWidth: 2,
              borderColor: color,
              borderRadius: 4,
            }}
          />
          <View
            style={{
              width: 18,
              height: 8,
              marginTop: 1,
              borderWidth: 2,
              borderColor: color,
              borderTopLeftRadius: 9,
              borderTopRightRadius: 9,
            }}
          />
        </>
      )}
    </View>
  );
}
