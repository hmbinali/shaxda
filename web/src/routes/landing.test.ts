import { render } from "@testing-library/svelte";
import { afterEach, expect, it, vi } from "vitest";
import Home from "./+page.svelte";

afterEach(() => vi.unstubAllEnvs());

it("keeps the current home and both play modes when the flag is unset", () => {
  vi.stubEnv("PUBLIC_MOBILE_LANDING", "");
  vi.stubEnv("PUBLIC_APP_STORE_ID", "1234567890");
  const view = render(Home);
  expect(view.getByRole("link", { name: "Ciyaar marti ah" })).toHaveAttribute(
    "href",
    "/online",
  );
  expect(view.getByRole("link", { name: "Ciyaar qalabkan" })).toHaveAttribute(
    "href",
    "/local",
  );
  expect(
    document.head.querySelector('meta[name="apple-itunes-app"]'),
  ).toBeNull();
  expect(view.queryByRole("link", { name: /Google Play/ })).toBeNull();
  expect(view.getByRole("link", { name: "hi@shaxda.app" })).toHaveAttribute(
    "href",
    "mailto:hi@shaxda.app",
  );
});

it("renders the discovery page, permanent destinations and both live listings", () => {
  vi.stubEnv("PUBLIC_MOBILE_LANDING", "true");
  vi.stubEnv("PUBLIC_APP_STORE_ID", "1234567890");
  const view = render(Home);
  expect(document.title).toBe("Shaxda — Ciyaarta Shaxda Soomaaliyeed");
  for (const href of [
    "/learn",
    "/local",
    "/legal",
    "/legal#tirtirid",
    "mailto:hi@shaxda.app",
  ])
    expect(
      view.container.querySelector(`a[href="${href}"]`),
    ).toBeInTheDocument();
  const words = view.container
    .querySelector("article")!
    .textContent.trim()
    .split(/\s+/);
  expect(words.length).toBeGreaterThanOrEqual(200);
  expect(words.length).toBeLessThanOrEqual(400);
  expect(view.getByRole("img")).toHaveAttribute(
    "src",
    "/images/learn/irmaan-example.jpg",
  );
  expect(view.getByRole("link", { name: /App Store/ })).toHaveAttribute(
    "href",
    "https://apps.apple.com/app/id1234567890",
  );
  expect(view.getByRole("link", { name: /Google Play/ })).toHaveAttribute(
    "href",
    "https://play.google.com/store/apps/details?id=app.shaxda.play",
  );
  expect(
    document.head.querySelector('meta[name="apple-itunes-app"]'),
  ).toHaveAttribute("content", "app-id=1234567890");
  const graph = JSON.parse(
    document.head.querySelector('script[type="application/ld+json"]')!
      .textContent,
  )["@graph"];
  expect(graph.map((entry: Record<string, unknown>) => entry["@type"])).toEqual(
    [
      "Organization",
      "WebSite",
      "VideoGame",
      "MobileApplication",
      "MobileApplication",
    ],
  );
});

it("can preview the landing before either store listing is advertised", () => {
  vi.stubEnv("PUBLIC_MOBILE_LANDING", "true");
  vi.stubEnv("PUBLIC_APP_STORE_ID", "");
  const view = render(Home);
  expect(view.getByRole("link", { name: "Baro xeerarka" })).toBeInTheDocument();
  expect(
    view.queryByRole("link", { name: /App Store|Google Play/ }),
  ).toBeNull();
  expect(
    document.head.querySelector('script[type="application/ld+json"]'),
  ).not.toHaveTextContent("MobileApplication");
});
