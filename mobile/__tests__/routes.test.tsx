import { render } from "@testing-library/react-native";
import { getMockConfig } from "expo-router/testing-library";
import { statSync } from "node:fs";
import { resolve } from "node:path";
import { routeTitles } from "../src/navigation/titles";
import StubScreen from "../src/ui/StubScreen";

const appDirectory = resolve(__dirname, "../app");
const status = "Waa la dhisayaa."; // TODO(translation-review)

test.each([
  "local/index.tsx",
  "local/ai.tsx",
  "learn/index.tsx",
  "learn/[lesson].tsx",
  "online.tsx",
  "quickmatch.tsx",
  "history.tsx",
  "match/[id]/index.tsx",
  "match/[id]/replay.tsx",
  "(tabs)/index.tsx",
  "(tabs)/leaderboard.tsx",
  "u/[username].tsx",
  "login.tsx",
  "register.tsx",
  "(tabs)/account.tsx",
  "account/avatar.tsx",
  "account/delete.tsx",
  "+not-found.tsx",
])("includes the route file %s", (file) => {
  expect(statSync(resolve(appDirectory, file)).isFile()).toBe(true);
});

test("the shared stub shows only its title and construction message", async () => {
  const title = routeTitles["local/index"];
  const screen = await render(<StubScreen title={title} lane="L2" />);

  expect(screen.getByRole("header", { name: title })).toBeVisible();
  expect(screen.getByText(status)).toBeVisible();
  expect(screen.getAllByText(/.+/)).toHaveLength(2);
});

test("Expo Router maps the three L8 link targets to their web paths", () => {
  const routes = getMockConfig(appDirectory).screens.__root.screens;
  expect(routes).toMatchObject({
    online: "online",
    "match/[id]/index": "match/:id",
    "u/[username]": "u/:username",
  });
});
