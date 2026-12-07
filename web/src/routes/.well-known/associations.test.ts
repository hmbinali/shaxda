import { afterEach, expect, it, vi } from "vitest";
import { GET as apple } from "./apple-app-site-association/+server";
import { GET as android } from "./assetlinks.json/+server";

afterEach(() => vi.unstubAllEnvs());

it("serves the iOS app ID and share paths as JSON without redirecting", async () => {
  const response = apple();
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toContain("application/json");
  const { applinks } = await response.json();
  expect(applinks.details).toEqual([
    {
      appIDs: ["42SV97WV96.app.shaxda.play"],
      components: [
        { "/": "/online" },
        { "/": "/match/*/*", exclude: true },
        { "/": "/match/?*" },
        { "/": "/u/*/*", exclude: true },
        { "/": "/u/?*" },
      ],
    },
  ]);
});

it("binds only configured Android signing certificates to the package", async () => {
  const first = Array(32).fill("ab").join(":");
  const next = Array(32).fill("12").join(":");
  vi.stubEnv("PUBLIC_ANDROID_APP_LINKS_SHA256", `${first}, ${next}`);
  const response = android();
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toContain("application/json");
  expect(await response.json()).toEqual([
    {
      relation: ["delegate_permission/common.handle_all_urls"],
      target: {
        namespace: "android_app",
        package_name: "app.shaxda.play",
        sha256_cert_fingerprints: [first.toUpperCase(), next],
      },
    },
  ]);
});

it("delegates nothing before signing setup and rejects a SHA-1 input", async () => {
  vi.stubEnv("PUBLIC_ANDROID_APP_LINKS_SHA256", "");
  expect(await android().json()).toEqual([]);
  vi.stubEnv("PUBLIC_ANDROID_APP_LINKS_SHA256", Array(20).fill("12").join(":"));
  expect(() => android()).toThrow();
});
