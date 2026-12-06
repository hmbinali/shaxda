import type { ExpoConfig } from "expo/config";

// Founder, 2026-12-06: reverse of the shaxda.app domain. Permanent once published.
const applicationId = "app.shaxda.play";

// The EAS project the founder created on 2026-12-06. Not a secret.
const easProjectId = "30630245-abe2-4427-870f-edeef2fb1dc2";

// A local dev client can verify a device-reachable HTTPS host with its own
// certificate. Production builds always associate the public site.
const testHost =
  process.env.EAS_BUILD_PROFILE === "production"
    ? undefined
    : process.env.SHAXDA_LINK_TEST_HOST;
if (testHost && !/^(?:[a-z0-9-]+\.)+[a-z0-9-]+$/i.test(testHost)) {
  throw new Error(
    "SHAXDA_LINK_TEST_HOST must be a hostname without a port or path.",
  );
}
const linkHost = testHost || "shaxda.app";

// The iOS Google client id reversed, so Google can return to the app.
// Not a secret (docs/mobile/sign-in-setup.md).
const googleIosUrlScheme =
  "com.googleusercontent.apps.438013044678-gmultrfla111mvge1n6jvio1sk3lght3";

export default {
  name: "Shaxda",
  slug: "shaxda",
  scheme: "shaxda",
  platforms: ["ios", "android"],
  orientation: "portrait",
  userInterfaceStyle: "light",
  ios: {
    bundleIdentifier: applicationId,
    usesAppleSignIn: true,
    associatedDomains: [
      `applinks:${linkHost}${testHost ? "?mode=developer" : ""}`,
    ],
  },
  android: {
    package: applicationId,
    intentFilters: [
      {
        action: "VIEW",
        autoVerify: true,
        category: ["BROWSABLE", "DEFAULT"],
        data: [
          { scheme: "https", host: linkHost, path: "/online" },
          { scheme: "https", host: linkHost, pathPrefix: "/match/" },
          { scheme: "https", host: linkHost, pathPrefix: "/u/" },
        ],
      },
    ],
  },
  plugins: [
    "expo-router",
    "expo-dev-client",
    "expo-system-ui",
    "expo-secure-store",
    "expo-asset",
    "expo-web-browser",
    "expo-image",
    "expo-apple-authentication",
    [
      "@react-native-google-signin/google-signin",
      { iosUrlScheme: googleIosUrlScheme },
    ],
  ],
  extra: { eas: { projectId: easProjectId } },
} satisfies ExpoConfig;
