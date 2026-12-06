function readConfig(testHost?: string, buildProfile?: string) {
  const savedHost = process.env.SHAXDA_LINK_TEST_HOST;
  const savedProfile = process.env.EAS_BUILD_PROFILE;
  try {
    if (testHost) process.env.SHAXDA_LINK_TEST_HOST = testHost;
    else delete process.env.SHAXDA_LINK_TEST_HOST;
    if (buildProfile) process.env.EAS_BUILD_PROFILE = buildProfile;
    else delete process.env.EAS_BUILD_PROFILE;
    jest.resetModules();
    return jest.requireActual<typeof import("./app.config")>("./app.config")
      .default;
  } finally {
    if (savedHost === undefined) delete process.env.SHAXDA_LINK_TEST_HOST;
    else process.env.SHAXDA_LINK_TEST_HOST = savedHost;
    if (savedProfile === undefined) delete process.env.EAS_BUILD_PROFILE;
    else process.env.EAS_BUILD_PROFILE = savedProfile;
  }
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
