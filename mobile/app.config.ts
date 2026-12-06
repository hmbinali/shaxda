import type { ExpoConfig } from "expo/config";

// TODO(founder): confirm bundle id
const applicationId = "app.shaxda";

export default {
  name: "Shaxda",
  slug: "shaxda",
  scheme: "shaxda",
  platforms: ["ios", "android"],
  orientation: "portrait",
  userInterfaceStyle: "light",
  ios: { bundleIdentifier: applicationId },
  android: { package: applicationId },
  plugins: [
    "expo-router",
    "expo-dev-client",
    "expo-system-ui",
    "expo-secure-store",
  ],
} satisfies ExpoConfig;
