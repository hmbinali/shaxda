import { act, fireEvent, render } from "@testing-library/react-native";
import { useState } from "react";
import { Pressable, Text } from "react-native";
import { subscribeSession } from "@/auth/session";
import { createRecordsClient, leaderboard } from "@/features/records/client";
import { fixtureTransport } from "@/features/records/fixtures";
import { useRecords } from "@/features/records/resource";
import { setAuthTokenSource } from "@/net/session";
import { webOrigin } from "@/net/origins";
import { responseFixtures } from "@shaxda/shared/api";
import { RecordsSession } from "./RecordsSession";

jest.mock("@/auth/session", () => ({ subscribeSession: jest.fn() }));
function Probe() {
  const [value, setValue] = useState("empty");
  const read = useRecords();
  return (
    <Pressable
      onPress={async () => {
        const page = await read(leaderboard);
        setValue(page.rows[0].username);
      }}
    >
      <Text>{value}</Text>
    </Pressable>
  );
}
test("session changes discard the previous viewer's mounted state", async () => {
  let changed!: () => void;
  const unsubscribe = jest.fn();
  jest.mocked(subscribeSession).mockImplementation((cb) => {
    changed = cb;
    return unsubscribe;
  });
  const app = await render(
    <RecordsSession client={createRecordsClient(fixtureTransport("signedOut"))}>
      <Probe />
    </RecordsSession>,
  );
  await fireEvent.press(app.getByText("empty"));
  expect(app.queryByText("empty")).toBeNull();
  await act(async () => changed());
  expect(app.getByText("empty")).toBeVisible();
  await app.unmount();
  expect(unsubscribe).toHaveBeenCalled();
});
test("the live client waits for a screen read and uses the web bearer transport", async () => {
  const request = jest
    .spyOn(global, "fetch")
    .mockResolvedValue(
      new Response(JSON.stringify(responseFixtures.leaderboard)),
    );
  setAuthTokenSource({ getToken: async () => "fixture", clear: jest.fn() });
  try {
    const app = await render(
      <RecordsSession>
        <Probe />
      </RecordsSession>,
    );
    expect(request).not.toHaveBeenCalled();
    await fireEvent.press(app.getByText("empty"));
    expect(request).toHaveBeenCalledWith(
      webOrigin() + leaderboard.path + "?limit=50",
      expect.objectContaining({
        method: "GET",
        credentials: "omit",
        redirect: "error",
        headers: expect.objectContaining({ Authorization: "Bearer fixture" }),
      }),
    );
    expect(
      app.getByText(responseFixtures.leaderboard.rows[0].username),
    ).toBeVisible();
  } finally {
    setAuthTokenSource(null);
    request.mockRestore();
  }
});
