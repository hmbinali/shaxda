import { act, render } from "@testing-library/react-native";
import { router } from "expo-router";
import { renderRouter } from "expo-router/testing-library";
import { messages } from "@shaxda/i18n";
import { createRef } from "react";
import { Alert, Text, type AlertButton } from "react-native";
import { LeaveGuard } from "./LeaveGuard";

const copy = messages.so.localGame;
const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
afterEach(() => alert.mockClear());

function routes(guard: React.ReactNode) {
  return {
    index: () => <Text>home</Text>,
    game: () => (
      <>
        {guard}
        <Text>game</Text>
      </>
    ),
  };
}
function press(style: AlertButton["style"]) {
  const buttons = alert.mock.calls.at(-1)![2]!;
  return act(async () =>
    buttons.find((button) => button.style === style)?.onPress?.(),
  );
}

test("leaving a guarded game asks first, and only a yes leaves", async () => {
  const app = await renderRouter(
    routes(<LeaveGuard active prompt={copy.prompts.leave} />),
  );
  await act(async () => router.push("/game"));
  expect(app.getPathname()).toBe("/game");

  await act(async () => router.back());
  expect(app.getPathname()).toBe("/game");
  expect(alert).toHaveBeenCalledTimes(1);
  expect(alert.mock.calls[0]![0]).toBe(copy.prompts.leave);
  await press("cancel");
  expect(app.getPathname()).toBe("/game");

  await act(async () => router.back());
  await press("destructive");
  expect(app.getPathname()).toBe("/");
});

test("a finished game and an already confirmed leave pass without a question", async () => {
  const allow = createRef<boolean>() as { current: boolean };
  allow.current = true;
  const app = await renderRouter(
    routes(<LeaveGuard active prompt={copy.prompts.leave} allow={allow} />),
  );
  await act(async () => router.push("/game"));
  await act(async () => router.back());
  expect(alert).not.toHaveBeenCalled();
  expect(app.getPathname()).toBe("/");

  const idle = await renderRouter(
    routes(<LeaveGuard active={false} prompt={copy.prompts.leave} />),
  );
  await act(async () => router.push("/game"));
  await act(async () => router.back());
  expect(alert).not.toHaveBeenCalled();
  expect(idle.getPathname()).toBe("/");
});

test("outside a navigator the guard renders nothing and does not throw", async () => {
  const screen = await render(
    <LeaveGuard active prompt={copy.prompts.leave} />,
  );
  expect(screen.toJSON()).toBeNull();
});
