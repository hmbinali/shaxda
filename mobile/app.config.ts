import type { ExpoConfig } from "expo/config";

// Founder, 2026-12-06: reverse of the shaxda.app domain. Permanent once published.
const applicationId = "app.shaxda.play";

// The EAS project the founder created on 2026-12-06. Not a secret.
const easProjectId = "30630245-abe2-4427-870f-edeef2fb1dc2";

// The store version. Keep it equal to mobile/package.json "version". EAS keeps
// the iOS buildNumber and Android versionCode remotely and raises them on every
// store build (eas.json: appVersionSource "remote", autoIncrement).
const version = "1.0.0";

// preview and production are release builds (eas.json). They read the backend
// origins and the Turnstile site key from EAS environment variables, which the
// repository never stores, so a build without them must stop here.
const buildProfile = process.env.EAS_BUILD_PROFILE;
const releaseBuild =
  buildProfile === "preview" || buildProfile === "production";
if (releaseBuild) checkReleaseEnv(buildProfile === "production");

function checkReleaseEnv(production: boolean) {
  // Name each variable directly: Expo inlines only static process.env reads.
  const required = {
    EXPO_PUBLIC_WEB_ORIGIN: process.env.EXPO_PUBLIC_WEB_ORIGIN,
    EXPO_PUBLIC_GAME_ORIGIN: process.env.EXPO_PUBLIC_GAME_ORIGIN,
    EXPO_PUBLIC_TURNSTILE_SITE_KEY: process.env.EXPO_PUBLIC_TURNSTILE_SITE_KEY,
  };
  const missing = Object.entries(required)
    .filter(([, value]) => !value?.trim())
    .map(([name]) => name);
  if (missing.length) {
    throw new Error(
      `Release build "${buildProfile}" needs the EAS environment variables ${missing.join(", ")}. See docs/mobile/release/build-and-submit.md.`,
    );
  }
  for (const [name, value] of Object.entries({
    EXPO_PUBLIC_WEB_ORIGIN: required.EXPO_PUBLIC_WEB_ORIGIN,
    EXPO_PUBLIC_GAME_ORIGIN: required.EXPO_PUBLIC_GAME_ORIGIN,
    EXPO_PUBLIC_SITE_ORIGIN: process.env.EXPO_PUBLIC_SITE_ORIGIN,
  })) {
    if (value === undefined) continue;
    let url: URL | undefined;
    try {
      url = new URL(value);
    } catch {
      url = undefined;
    }
    // The app compares the configured value with URL.origin, so a trailing
    // slash or path would crash it at launch.
    if (url?.protocol !== "https:" || url.origin !== value) {
      throw new Error(
        `${name} must be a bare https origin such as https://shaxda.app.`,
      );
    }
  }
  const key = process.env.EXPO_PUBLIC_TURNSTILE_SITE_KEY ?? "";
  if (!/^[A-Za-z0-9_-]+$/.test(key)) {
    throw new Error("EXPO_PUBLIC_TURNSTILE_SITE_KEY is not a site key.");
  }
  // Cloudflare's dummy site keys pass or fail every visitor.
  if (production && /^[123]x0{20}[A-F]{2}$/.test(key)) {
    throw new Error(
      "EXPO_PUBLIC_TURNSTILE_SITE_KEY is a Cloudflare test key; production needs the real site key.",
    );
  }
  if (process.env.EXPO_PUBLIC_MAESTRO_ACCOUNT) {
    throw new Error(
      "EXPO_PUBLIC_MAESTRO_ACCOUNT is for local test builds only.",
    );
  }
  // Board probes log at error level; preview builds may keep them for profiling.
  if (production && process.env.EXPO_PUBLIC_FEEL_PROBES) {
    throw new Error(
      "EXPO_PUBLIC_FEEL_PROBES is for profiling builds only; production must leave it unset.",
    );
  }
}

// A local dev client can verify a device-reachable HTTPS host with its own
// certificate. Production builds always associate the public site.
const testHost =
  buildProfile === "production" ? undefined : process.env.SHAXDA_LINK_TEST_HOST;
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

// Walnut and Paper, from docs/design/rebrand (Alwaax).
const walnut = "#3B2418";
const paper = "#FBF8F2";

export default {
  name: "Shaxda",
  slug: "shaxda",
  scheme: "shaxda",
  version,
  platforms: ["ios", "android"],
  orientation: "portrait",
  userInterfaceStyle: "light",
  icon: "./assets/icon.png",
  ios: {
    bundleIdentifier: applicationId,
    usesAppleSignIn: true,
    associatedDomains: [
      `applinks:${linkHost}${testHost ? "?mode=developer" : ""}`,
    ],
    // HTTPS only: no encryption beyond what the OS provides.
    config: { usesNonExemptEncryption: false },
    // Required-reason APIs used by the app and its pods (checked against every
    // PrivacyInfo.xcprivacy under node_modules and ios/Pods on 2026-12-08).
    privacyManifests: {
      NSPrivacyTracking: false,
      NSPrivacyTrackingDomains: [],
      NSPrivacyCollectedDataTypes: [],
      NSPrivacyAccessedAPITypes: [
        {
          NSPrivacyAccessedAPIType: "NSPrivacyAccessedAPICategoryUserDefaults",
          NSPrivacyAccessedAPITypeReasons: ["CA92.1"],
        },
        {
          NSPrivacyAccessedAPIType: "NSPrivacyAccessedAPICategoryFileTimestamp",
          NSPrivacyAccessedAPITypeReasons: ["C617.1", "0A2A.1", "3B52.1"],
        },
        {
          NSPrivacyAccessedAPIType:
            "NSPrivacyAccessedAPICategorySystemBootTime",
          NSPrivacyAccessedAPITypeReasons: ["35F9.1"],
        },
        {
          NSPrivacyAccessedAPIType: "NSPrivacyAccessedAPICategoryDiskSpace",
          NSPrivacyAccessedAPITypeReasons: ["E174.1", "85F4.1"],
        },
      ],
    },
  },
  android: {
    package: applicationId,
    adaptiveIcon: {
      foregroundImage: "./assets/adaptive-foreground.png",
      monochromeImage: "./assets/adaptive-monochrome.png",
      backgroundColor: walnut,
    },
    // React Native, old storage libraries and expo-secure-store add these;
    // the app uses none (secure-store never asks for biometrics here).
    blockedPermissions: [
      "android.permission.SYSTEM_ALERT_WINDOW",
      "android.permission.READ_EXTERNAL_STORAGE",
      "android.permission.WRITE_EXTERNAL_STORAGE",
      "android.permission.USE_BIOMETRIC",
      "android.permission.USE_FINGERPRINT",
    ],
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
    // Its Xcode build phase strips the dev-launcher local-network keys from
    // every non-DEBUG build.
    "expo-dev-client",
    "expo-system-ui",
    // Interim launch screen: the corner mark on Paper, light only.
    [
      "expo-splash-screen",
      {
        image: "./assets/splash-icon.png",
        imageWidth: 120,
        resizeMode: "contain",
        backgroundColor: paper,
      },
    ],
    // The app never uses biometrics; false drops the English Face ID prompt.
    ["expo-secure-store", { faceIDPermission: false }],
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
