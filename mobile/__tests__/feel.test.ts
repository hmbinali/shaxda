/// <reference types="node" />

import { readdirSync } from "node:fs";
import { join } from "node:path";
import * as Haptics from "expo-haptics";
import { feel, type HapticEvent } from "../src/feel";
import { getLastSoundEvent } from "../src/feel/sound";
import { soundEvents } from "../src/feel/soundEvents";

jest.mock("expo-haptics");

const calls = {
  selection: jest.mocked(Haptics.selectionAsync),
  impact: jest.mocked(Haptics.impactAsync),
  notification: jest.mocked(Haptics.notificationAsync),
};

const mappings = {
  select: ["selection", []],
  place: ["impact", ["medium"]],
  move: ["impact", ["medium"]],
  jare: ["notification", ["success"]],
  capture: ["impact", ["rigid"]],
  invalid: ["notification", ["warning"]],
  win: ["notification", ["success"]],
  loss: ["notification", ["error"]],
} as const satisfies Record<HapticEvent, [keyof typeof calls, string[]]>;

const hapticEvents = Object.keys(mappings) as HapticEvent[];

beforeEach(() => {
  jest.clearAllMocks();
  feel.setHapticsEnabled(true);
  feel.setSoundEnabled(true);
});

test.each(hapticEvents)(
  "%s triggers exactly its mapped haptic",
  async (event) => {
    await feel.haptic(event);
    const [method, args] = mappings[event];
    for (const [name, nativeCall] of Object.entries(calls)) {
      expect(nativeCall.mock.calls).toEqual(name === method ? [args] : []);
    }
  },
);

test("disabling haptics silences all events until re-enabled", async () => {
  feel.setHapticsEnabled(false);
  for (const event of hapticEvents) await feel.haptic(event);
  for (const nativeCall of Object.values(calls)) {
    expect(nativeCall).not.toHaveBeenCalled();
  }
  feel.setHapticsEnabled(true);
  await feel.haptic("select");
  expect(calls.selection).toHaveBeenCalledTimes(1);
});

test("a rejected native call lets the game continue", async () => {
  calls.impact.mockRejectedValueOnce(new Error("unavailable"));
  await expect(feel.haptic("place")).resolves.toBeUndefined();
});

test("a synchronous native failure lets the game continue", async () => {
  calls.selection.mockImplementationOnce(() => {
    throw new Error("unavailable");
  });
  await expect(feel.haptic("select")).resolves.toBeUndefined();
});

test("mobile events match the WAV cues shipped by the web game", () => {
  const webCues = readdirSync(join(__dirname, "../../web/static/sounds"))
    .filter((file) => file.endsWith(".wav"))
    .map((file) => file.slice(0, -4));
  expect([...soundEvents].sort()).toEqual(webCues.sort());
});

test("muting sound skips cues without disabling haptics", async () => {
  feel.playSound("place");
  feel.setSoundEnabled(false);
  feel.playSound("capture");
  expect(getLastSoundEvent()).toBe("place");
  await feel.haptic("capture");
  expect(calls.impact).toHaveBeenCalledWith("rigid");

  feel.setSoundEnabled(true);
  feel.setHapticsEnabled(false);
  for (const event of soundEvents) {
    feel.playSound(event);
    expect(getLastSoundEvent()).toBe(event);
  }
});
