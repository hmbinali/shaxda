import {
  fireEvent,
  getMockConfig,
  renderRouter,
} from "expo-router/testing-library";
import { resolve } from "node:path";
import { Text } from "react-native";
import { siteContent } from "@shaxda/i18n";
import { createRecordsClient } from "@/features/records/client";
import { fixtureTransport } from "@/features/records/fixtures";
import LeaderboardScreen from "@/features/records/LeaderboardScreen";
import { RecordsProvider } from "@/features/records/resource";
import TabLayout from "../../app/(tabs)/_layout";

test("the three tab URLs each have a single owner in the app directory", () => {
  const routes = getMockConfig(resolve(__dirname, "../../app")).screens.__root
    .screens;
  expect(routes).toHaveProperty("(tabs)");
  for (const old of ["index", "leaderboard", "account/index"])
    expect(routes).not.toHaveProperty(old);
  expect(routes["(tabs)"]).toMatchObject({
    screens: { index: "", leaderboard: "leaderboard", account: "account" },
  });
});
test("Ciyaar opens first and each tab keeps its public URL", async () => {
  const transport = jest.fn(fixtureTransport("signedOut"));
  const client = createRecordsClient(transport);
  const app = await renderRouter(
    {
      "(tabs)/_layout": () => (
        <RecordsProvider client={client}>
          <TabLayout />
        </RecordsProvider>
      ),
      "(tabs)/index": () => <Text>home</Text>,
      // The real route wraps this screen in the live session provider.
      "(tabs)/leaderboard": () => <LeaderboardScreen />,
      "(tabs)/account": () => <Text>account</Text>,
    },
    { initialUrl: "/" },
  );
  expect(app.getByText("home")).toBeVisible();
  expect(transport).not.toHaveBeenCalled();
  for (const [id, url] of [
    ["leaderboard", "/leaderboard"],
    ["account", "/account"],
    ["index", "/"],
  ]) {
    await fireEvent.press(app.getByTestId("tab-" + id));
    expect(app.getPathname()).toBe(url);
    if (id === "leaderboard")
      expect(
        await app.findByText(siteContent.so.pages.login.title),
      ).toBeVisible();
  }
});
