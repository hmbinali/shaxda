import * as native from "expo-haptics";
import {
  celebrateWin,
  haptic,
  setHapticsEnabled,
  type HapticEvent,
} from "./haptics";

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers();
  setHapticsEnabled(true);
});
afterEach(() => jest.useRealTimers());

test("selection, landings, jare, capture and illegal actions use their native cues", async () => {
  for (const event of [
    "select",
    "place",
    "move",
    "jare",
    "capture",
    "invalid",
  ] as const)
    await haptic(event);
  expect(native.selectionAsync).toHaveBeenCalledTimes(1);
  expect(jest.mocked(native.impactAsync).mock.calls).toEqual([
    ["medium"],
    ["medium"],
    ["rigid"],
  ]);
  expect(jest.mocked(native.notificationAsync).mock.calls).toEqual([
    ["success"],
    ["warning"],
  ]);
});

test.each(["finish", "disable", "mute"] as const)(
  "the victory accent and success pattern handle %s",
  async (mode) => {
    const controller = new AbortController();
    const victory = celebrateWin(controller.signal);
    expect(native.impactAsync).toHaveBeenCalledWith("heavy");
    await jest.advanceTimersByTimeAsync(119);
    expect(native.notificationAsync).not.toHaveBeenCalled();
    if (mode === "disable") setHapticsEnabled(false);
    if (mode === "mute") controller.abort();
    await jest.advanceTimersByTimeAsync(1);
    await victory;
    expect(native.notificationAsync).toHaveBeenCalledTimes(
      mode === "finish" ? 1 : 0,
    );
  },
);

test("disabling haptics suppresses every event", async () => {
  setHapticsEnabled(false);
  const events: HapticEvent[] = [
    "select",
    "place",
    "move",
    "jare",
    "capture",
    "invalid",
    "win",
    "loss",
  ];
  for (const event of events) await haptic(event);
  await celebrateWin(new AbortController().signal);
  expect(native.impactAsync).not.toHaveBeenCalled();
  expect(native.selectionAsync).not.toHaveBeenCalled();
  expect(native.notificationAsync).not.toHaveBeenCalled();
});
