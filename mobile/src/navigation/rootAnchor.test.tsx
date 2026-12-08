import { act, renderRouter } from "expo-router/testing-library";
import { router, Slot } from "expo-router";
import { Text } from "react-native";
import RootLayout, { unstable_settings } from "../../app/_layout";
import { routeTitles } from "./titles";

// The root layout starts the session stores when it loads; this test is about
// its stack only.
jest.mock("@/auth/session", () => ({ initializeAuth: jest.fn() }));
jest.mock("@/features/collection/equippedSkin", () => ({
  startEquippedSkin: jest.fn(),
}));
jest.mock("@/features/quickmatch/runtime", () => ({
  configureQuickMatchSession: jest.fn(),
}));
jest.mock("@/theme", () => ({
  ...jest.requireActual("@/theme"),
  useShaxdaFonts: () => [true, null],
}));

test("a link that starts the app on a stack screen keeps the tabs under it", async () => {
  const app = await renderRouter(
    {
      _layout: { default: RootLayout, unstable_settings },
      "(tabs)/_layout": () => <Slot />,
      "(tabs)/index": () => <Text>home</Text>,
      // Every screen the root stack names, so it renders as it does in the app.
      ...Object.fromEntries(
        Object.keys(routeTitles).map((name) => [
          name,
          () => <Text>{name}</Text>,
        ]),
      ),
    },
    { initialUrl: "/local" },
  );
  expect(app.getByText("local/index")).toBeVisible();
  expect(app.getPathname()).toBe("/local");
  expect(router.canGoBack()).toBe(true);

  await act(() => router.back());
  expect(app.getPathname()).toBe("/");
  expect(app.getByText("home")).toBeVisible();
});
