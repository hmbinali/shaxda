import { render, renderHook } from "@testing-library/react-native";
import { celebrateWin } from "../feel/haptics";
import { playSound } from "../feel";
import { AccessibilityInfo, Animated } from "react-native";
import {
  gameFixtures,
  learningActionScripts,
  learningFixtures,
} from "@shaxda/shared";
import { applyAction, createInitialState } from "@shaxda/game-engine";
import { Board } from "./Board";
import { useBoardFeedback } from "./useBoardFeedback";
import type { BoardProps } from "./types";
import { pointCenter } from "./geometry";
import { actionPath, useActionMotion } from "./useActionMotion";

jest.mock("../feel/haptics", () => ({ celebrateWin: jest.fn() }));
jest.mock("../feel/sound", () => ({ preloadSounds: jest.fn() }));
jest.mock("../feel/preferences", () => ({ loadFeelPreferences: jest.fn() }));
jest.mock("../feel", () => ({ playSound: jest.fn(), haptic: jest.fn() }));

const { actions } = learningActionScripts.repeatedJareIrmaan;
const state = learningFixtures.repeatedJareFormed;
const move = { action: actions[0], nonce: 1, formedJare: true };

test("travel uses perspective and capture flies into the opponent's measured tray", () => {
  expect(actionPath(actions[0], 300, "B", undefined)).toMatchObject({
    from: pointCenter("O4", 300, "B"),
    to: pointCenter("O3", 300, "B"),
    hidden: "O3",
    player: "A",
  });
  const target = { x: 140, y: -35 };
  expect(actionPath(actions[1], 300, "B", { B: target })).toMatchObject({
    from: pointCenter("M1", 300, "B"),
    to: target,
    hidden: null,
    player: "B",
  });
  expect(actionPath(actions[1], 300, "A", undefined)?.to.y).toBe(0);
});

test("a fresh forward nonce animates once, a scrub cancels travel, reduced motion snaps", async () => {
  const timing = jest.spyOn(Animated, "timing").mockImplementation(() => ({
    start: jest.fn(),
    stop: jest.fn(),
    reset: jest.fn(),
  }));
  try {
    const { result, rerender } = await renderHook(
      ({ event, reduced }: { event: typeof move | null; reduced: boolean }) =>
        useActionMotion({ state, lastAction: event, size: 300 }, reduced, null),
      { initialProps: { event: move, reduced: false } },
    );
    expect(result.current).toBeNull();
    await rerender({ event: { ...move, nonce: 2 }, reduced: false });
    expect(result.current?.hidden).toBe("O3");
    await rerender({ event: { ...move, nonce: 2 }, reduced: false });
    expect(timing).toHaveBeenCalledTimes(1);
    await rerender({ event: null, reduced: false });
    expect(result.current).toBeNull();
    await rerender({ event: { ...move, nonce: 3 }, reduced: true });
    expect(result.current).toBeNull();
    await rerender({ event: { ...move, nonce: 3 }, reduced: false });
    expect(timing).toHaveBeenCalledTimes(1);
  } finally {
    timing.mockRestore();
  }
});

test("the annotated repeated jare and irmaan label just their three lit points", async () => {
  const props = {
    state,
    selected: null,
    size: 300,
    interactive: false,
    muted: true,
  };
  const screen = await render(<Board {...props} jareContext="repeatedJare" />);
  expect(screen.getAllByLabelText(/Jare soo noqnoqda/)).toHaveLength(3);
  await screen.rerender(<Board {...props} jareContext="irmaan" />);
  expect(screen.getAllByLabelText(/Irmaan/)).toHaveLength(3);
  await screen.rerender(
    <Board {...props} state={createInitialState("A")} jareContext="irmaan" />,
  );
  expect(screen.queryAllByLabelText(/Irmaan/)).toHaveLength(0);
});

test("a terminal nonce announces the winner and plays the capture and victory cues once", async () => {
  const sound = jest.mocked(playSound);
  const victory = jest.mocked(celebrateWin);
  const announce = jest
    .spyOn(AccessibilityInfo, "announceForAccessibility")
    .mockImplementation(() => {});
  try {
    const state = gameFixtures.capturePending;
    const action = { type: "capture", player: "A", point: "O5" } as const;
    const result = applyAction(state, action);
    if (!result.ok) throw new Error(result.error);
    const props = { state, selected: null, size: 300, interactive: true };
    const { rerender } = await renderHook(
      (props: BoardProps) => useBoardFeedback(props),
      { initialProps: props },
    );
    const end = {
      ...props,
      state: result.state,
      interactive: false,
      lastAction: { nonce: 1, action, formedJare: false },
    };
    await rerender(end);
    await rerender(end);
    expect(sound.mock.calls).toEqual([["capture"], ["win"]]);
    expect(victory.mock.calls).toEqual([
      [expect.objectContaining({ aborted: false })],
    ]);
    const signal = victory.mock.calls[0][0];
    await rerender({ ...end, muted: true });
    expect(signal?.aborted).toBe(true);
    expect(announce.mock.calls[0]?.[0]).toContain("Guuleystay");
  } finally {
    jest.restoreAllMocks();
  }
});

test.each([
  ["B", [["capture"], ["loss"]], "loss"],
  ["A", [["capture"], ["win"]], null],
  [undefined, [["capture"], ["win"]], null],
] as const)(
  "a device that plays seat %s hears %j when seat A wins",
  async (viewer, cues, felt) => {
    const { haptic } = jest.requireMock("../feel") as {
      haptic: jest.Mock;
    };
    const sound = jest.mocked(playSound);
    const victory = jest.mocked(celebrateWin);
    jest
      .spyOn(AccessibilityInfo, "announceForAccessibility")
      .mockImplementation(() => {});
    try {
      sound.mockClear();
      victory.mockClear();
      haptic.mockClear();
      const state = gameFixtures.capturePending;
      const action = { type: "capture", player: "A", point: "O5" } as const;
      const result = applyAction(state, action);
      if (!result.ok) throw new Error(result.error);
      const props = { state, selected: null, size: 300, interactive: false };
      const { rerender } = await renderHook(
        (props: BoardProps) => useBoardFeedback(props),
        { initialProps: { ...props, viewer } },
      );
      await rerender({
        ...props,
        viewer,
        state: result.state,
        lastAction: { nonce: 1, action, formedJare: false },
      });
      expect(sound.mock.calls).toEqual(cues);
      expect(victory).toHaveBeenCalledTimes(felt ? 0 : 1);
      expect(haptic.mock.calls).toEqual(felt ? [[felt]] : []);
    } finally {
      jest.restoreAllMocks();
    }
  },
);
