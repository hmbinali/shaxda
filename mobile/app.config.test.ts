import { readFileSync } from "node:fs";
import { join } from "node:path";

const envNames = [
  "SHAXDA_LINK_TEST_HOST",
  "EAS_BUILD_PROFILE",
  "EXPO_PUBLIC_WEB_ORIGIN",
  "EXPO_PUBLIC_GAME_ORIGIN",
  "EXPO_PUBLIC_SITE_ORIGIN",
  "EXPO_PUBLIC_TURNSTILE_SITE_KEY",
  "EXPO_PUBLIC_MAESTRO_ACCOUNT",
  "EXPO_PUBLIC_FEEL_PROBES",
] as const;
type Env = Partial<Record<(typeof envNames)[number], string>>;

function readConfigWith(env: Env) {
  const saved = envNames.map((name) => [name, process.env[name]] as const);
  try {
    for (const name of envNames) {
      if (env[name] === undefined) delete process.env[name];
      else process.env[name] = env[name];
    }
    jest.resetModules();
    return jest.requireActual<typeof import("./app.config")>("./app.config")
      .default;
  } finally {
    for (const [name, value] of saved) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  }
}

const releaseEnv = {
  EXPO_PUBLIC_WEB_ORIGIN: "https://shaxda.app",
  EXPO_PUBLIC_GAME_ORIGIN: "https://shaxda.app",
  EXPO_PUBLIC_TURNSTILE_SITE_KEY: "0x4AAAAAAAexampleSiteKey",
} satisfies Env;

function readConfig(testHost?: string, buildProfile?: string) {
  return readConfigWith({
    ...(buildProfile ? releaseEnv : {}),
    SHAXDA_LINK_TEST_HOST: testHost,
    EAS_BUILD_PROFILE: buildProfile,
  });
}

it("registers HTTPS share links and keeps the native sign-in scheme", () => {
  const config = readConfig();
  expect(config.ios.associatedDomains).toEqual(["applinks:shaxda.app"]);
  expect(config.ios.bundleIdentifier).toBe("app.shaxda.play");
  expect(config.android.package).toBe(config.ios.bundleIdentifier);
  expect(config.android.intentFilters).toEqual([
    {
      action: "VIEW",
      autoVerify: true,
      category: ["BROWSABLE", "DEFAULT"],
      data: [
        { scheme: "https", host: "shaxda.app", path: "/online" },
        { scheme: "https", host: "shaxda.app", pathPrefix: "/match/" },
        { scheme: "https", host: "shaxda.app", pathPrefix: "/u/" },
      ],
    },
  ]);
  expect(config.scheme).toBe("shaxda");
});

it("uses associated-domains developer mode only for a local test host", () => {
  const local = readConfig("links.test");
  expect(local.ios.associatedDomains).toEqual([
    "applinks:links.test?mode=developer",
  ]);
  expect(
    local.android.intentFilters[0].data.every(
      ({ host }) => host === "links.test",
    ),
  ).toBe(true);
  expect(readConfig("links.test", "production").ios.associatedDomains).toEqual([
    "applinks:shaxda.app",
  ]);
  expect(() => readConfig("https://links.test:5173")).toThrow("hostname");
});

it("keeps the store version in step with package.json", () => {
  const pkg = JSON.parse(
    readFileSync(join(__dirname, "package.json"), "utf8"),
  ) as { version: string };
  expect(readConfig().version).toBe("1.0.0");
  expect(pkg.version).toBe(readConfig().version);
});

it("leaves local and development builds free of release variables", () => {
  expect(() => readConfigWith({})).not.toThrow();
  expect(() =>
    readConfigWith({ EAS_BUILD_PROFILE: "development" }),
  ).not.toThrow();
});

it.each(["preview", "production"])(
  "fails a %s build that lacks the Turnstile key or origins",
  (profile) => {
    expect(() => readConfigWith({ EAS_BUILD_PROFILE: profile })).toThrow(
      "EXPO_PUBLIC_WEB_ORIGIN, EXPO_PUBLIC_GAME_ORIGIN, EXPO_PUBLIC_TURNSTILE_SITE_KEY",
    );
    expect(() =>
      readConfigWith({
        ...releaseEnv,
        EAS_BUILD_PROFILE: profile,
        EXPO_PUBLIC_TURNSTILE_SITE_KEY: "  ",
      }),
    ).toThrow("EXPO_PUBLIC_TURNSTILE_SITE_KEY");
    expect(() =>
      readConfigWith({ ...releaseEnv, EAS_BUILD_PROFILE: profile }),
    ).not.toThrow();
  },
);

it("rejects release origins the app would refuse at launch", () => {
  for (const [name, value] of [
    ["EXPO_PUBLIC_WEB_ORIGIN", "https://shaxda.app/"],
    ["EXPO_PUBLIC_GAME_ORIGIN", "http://shaxda.app"],
    ["EXPO_PUBLIC_SITE_ORIGIN", "https://shaxda.app/online"],
    ["EXPO_PUBLIC_WEB_ORIGIN", "shaxda.app"],
  ] as const) {
    expect(() =>
      readConfigWith({
        ...releaseEnv,
        EAS_BUILD_PROFILE: "production",
        [name]: value,
      }),
    ).toThrow(`${name} must be a bare https origin`);
  }
});

it("keeps Cloudflare test keys and the Maestro account out of production", () => {
  const testKey = {
    EXPO_PUBLIC_TURNSTILE_SITE_KEY: "1x00000000000000000000AA",
  };
  expect(() =>
    readConfigWith({ ...releaseEnv, ...testKey, EAS_BUILD_PROFILE: "preview" }),
  ).not.toThrow();
  expect(() =>
    readConfigWith({
      ...releaseEnv,
      ...testKey,
      EAS_BUILD_PROFILE: "production",
    }),
  ).toThrow("Cloudflare test key");
  expect(() =>
    readConfigWith({
      ...releaseEnv,
      EAS_BUILD_PROFILE: "production",
      EXPO_PUBLIC_MAESTRO_ACCOUNT: "1",
    }),
  ).toThrow("EXPO_PUBLIC_MAESTRO_ACCOUNT");
});

it("keeps the board probes out of production but lets preview profile", () => {
  const probes = { EXPO_PUBLIC_FEEL_PROBES: "1" };
  expect(() =>
    readConfigWith({ ...releaseEnv, ...probes, EAS_BUILD_PROFILE: "preview" }),
  ).not.toThrow();
  expect(() =>
    readConfigWith({
      ...releaseEnv,
      ...probes,
      EAS_BUILD_PROFILE: "production",
    }),
  ).toThrow("EXPO_PUBLIC_FEEL_PROBES");
});

it("ships the brand icons and drops prompts and permissions the app never uses", () => {
  const config = readConfig();
  expect(config.icon).toBe("./assets/icon.png");
  expect(config.android.adaptiveIcon).toEqual({
    foregroundImage: "./assets/adaptive-foreground.png",
    monochromeImage: "./assets/adaptive-monochrome.png",
    backgroundColor: "#3B2418",
  });
  expect(config.plugins).toContainEqual([
    "expo-splash-screen",
    {
      image: "./assets/splash-icon.png",
      imageWidth: 120,
      resizeMode: "contain",
      backgroundColor: "#FBF8F2",
    },
  ]);
  expect(config.plugins).toContainEqual([
    "expo-secure-store",
    { faceIDPermission: false },
  ]);
  expect(config.android.blockedPermissions).toEqual([
    "android.permission.SYSTEM_ALERT_WINDOW",
    "android.permission.READ_EXTERNAL_STORAGE",
    "android.permission.WRITE_EXTERNAL_STORAGE",
    "android.permission.USE_BIOMETRIC",
    "android.permission.USE_FINGERPRINT",
  ]);
  expect(config.ios.config).toEqual({ usesNonExemptEncryption: false });
  expect(config.ios.privacyManifests.NSPrivacyTracking).toBe(false);
  expect(
    config.ios.privacyManifests.NSPrivacyAccessedAPITypes.map(
      ({ NSPrivacyAccessedAPIType }) => NSPrivacyAccessedAPIType,
    ),
  ).toEqual([
    "NSPrivacyAccessedAPICategoryUserDefaults",
    "NSPrivacyAccessedAPICategoryFileTimestamp",
    "NSPrivacyAccessedAPICategorySystemBootTime",
    "NSPrivacyAccessedAPICategoryDiskSpace",
  ]);
});
