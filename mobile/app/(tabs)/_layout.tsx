import { Tabs } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { tabTitles } from "@/navigation/titles";
import { TabIcon } from "@/navigation/TabIcon";
import { theme } from "@/theme";

export default function TabLayout() {
  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={{ flex: 1, backgroundColor: theme.colors.background }}
    >
      <Tabs
        screenOptions={{
          headerShown: false,
          lazy: true,
          sceneStyle: { backgroundColor: theme.colors.background },
          tabBarStyle: {
            backgroundColor: theme.colors.surface,
            borderTopColor: theme.palette.maple,
          },
          tabBarActiveTintColor: theme.palette.walnut,
          tabBarInactiveTintColor: theme.colors.textMuted,
          tabBarLabelStyle: theme.typography.label,
        }}
      >
        {(["index", "leaderboard", "account"] as const).map((name) => (
          <Tabs.Screen
            key={name}
            name={name}
            options={{
              title: tabTitles[name],
              tabBarAccessibilityLabel: tabTitles[name],
              tabBarButtonTestID: "tab-" + name,
              tabBarIcon: ({ focused }) => (
                <TabIcon name={name} focused={focused} />
              ),
            }}
          />
        ))}
      </Tabs>
    </SafeAreaView>
  );
}
