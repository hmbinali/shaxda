import { render } from "@testing-library/svelte";
import { createRawSnippet } from "svelte";
import { afterEach, expect, it, vi } from "vitest";
import Layout from "./+layout.svelte";

const page = vi.hoisted(() => ({
  url: new URL("https://shaxda.example/"),
  route: { id: "/" },
}));
vi.mock("$app/state", () => ({ page }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

function visit(route: string, path: string, flag: string, storeId: string) {
  page.route.id = route;
  page.url = new URL(path, "https://shaxda.example");
  vi.stubEnv("PUBLIC_MOBILE_LANDING", flag);
  vi.stubEnv("PUBLIC_APP_STORE_ID", storeId);
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(new Response(null, { status: 204 })),
  );
  return render(Layout, {
    data: { account: null },
    children: createRawSnippet(() => ({ render: () => "<section></section>" })),
  });
}

it.each([
  ["/learn", "/learn"],
  ["/local", "/local"],
  ["/online", "/online?room=ABCDEFGH"],
  ["/match/[id]", "/match/AAAAAAAAAAAAAAAAAAAA?a=4"],
  ["/u/[username]", "/u/player_7"],
])("offers both stores and the iOS banner on %s", (route, path) => {
  const view = visit(route, path, "true", "1234567890");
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
});

it.each([
  ["/learn", "/learn", "", "1234567890"],
  ["/local", "/local", "true", ""],
  ["/match/[id]", "/match/bad", "true", "invalid"],
  ["/online", "/online", "true", "1234567890"],
  ["/account", "/account", "true", "1234567890"],
])(
  "omits the store actions on %s (%s, flag %s, ID %s)",
  (route, path, flag, id) => {
    const view = visit(route, path, flag, id);
    expect(
      view.queryByRole("link", { name: /App Store|Google Play/ }),
    ).toBeNull();
    expect(
      document.head.querySelector('meta[name="apple-itunes-app"]'),
    ).toBeNull();
  },
);
