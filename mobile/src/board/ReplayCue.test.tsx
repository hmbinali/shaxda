import {
  applyAction,
  completedJareLines,
  replayActions,
  type GameAction,
  type GameState,
  type PointId,
} from "@shaxda/game-engine";
import {
  gameFixtures,
  learningActionScripts,
  learningFixtures,
} from "@shaxda/shared";
import { act, render, screen } from "@testing-library/react-native";
import { AccessibilityInfo, Animated } from "react-native";
import { haptic, playSound } from "../feel";
import { palette } from "../theme/colors";
import { Board, type BoardProps } from "./index";
import { JareGlow } from "./JareLine";
import { pointCenter } from "./geometry";

// Keep the actual Skia drawing tree available to the test renderer.
jest.mock(
  "@shopify/react-native-skia",
  () => jest.requireActual("./testing/skiaHosts").skiaHosts,
);
jest.mock("../feel", () => ({ playSound: jest.fn(), haptic: jest.fn() }));
jest.mock("../feel/sound", () => ({ preloadSounds: jest.fn() }));
jest.mock("../feel/preferences", () => ({ loadFeelPreferences: jest.fn() }));

const props = {
  selected: null,
  interactive: false,
  size: 300,
  perspective: "B",
} as const;
const at = (point: PointId) =>
  pointCenter(point, props.size, props.perspective);
function rings(color: string) {
  return screen.container
    .queryAll((node) => node.type === "skCircle" && node.props.color === color)
    .map(({ props: { cx, cy } }) => ({ x: cx, y: cy }));
}
function litLines() {
  return screen.container
    .queryAll(
      (node) => node.type === "skLine" && node.props.color === palette.honey,
    )
    .map(({ props: { p1, p2 } }) => [p1, p2]);
}
function after(state: GameState, action: GameAction) {
  const result = applyAction(state, action);
  if (!result.ok) throw new Error(result.error);
  return result.state;
}

afterEach(() => {
  jest.restoreAllMocks();
  jest.clearAllMocks();
  jest.useRealTimers();
});

test.each([false, true])(
  "a paused placement keeps both jare lines and their points (Reduce Motion %s)",
  async (reduced) => {
    jest.useFakeTimers();
    jest
      .spyOn(AccessibilityInfo, "isReduceMotionEnabled")
      .mockResolvedValue(reduced);
    const timing = jest.spyOn(Animated, "timing");
    const announce = jest.spyOn(AccessibilityInfo, "announceForAccessibility");
    const points: PointId[] = [
      "O1",
      "M1",
      "O2",
      "M3",
      "O4",
      "I4",
      "O5",
      "I7",
      "O3",
    ];
    const placed = replayActions(
      "A",
      points.map((point, i) => ({
        type: "place",
        player: i % 2 === 0 ? "A" : "B",
        point,
      })),
    );
    if (!placed.ok) throw new Error(placed.error);
    const cue = {
      action: { type: "place", player: "A", point: "O3" },
      jareLines: completedJareLines(placed.state.board, "O3", "A"),
    } as const;
    const board = (replayCue?: BoardProps["replayCue"]) => (
      <Board
        {...props}
        state={placed.state}
        lastAction={null}
        replayCue={replayCue}
      />
    );

    await render(board(cue));
    await act(async () => jest.advanceTimersByTime(5000));
    expect(litLines()).toEqual([
      [at("O1"), at("O3")],
      [at("O3"), at("O5")],
    ]);
    expect(rings(palette.honey)).toEqual([
      at("O1"),
      at("O2"),
      at("O3"),
      at("O4"),
      at("O5"),
    ]);
    expect(rings(palette.selected)).toEqual([at("O3")]);

    await screen.rerender(board(null));
    expect(rings(palette.selected)).toEqual([]);
    expect(litLines()).toEqual([]);
    await screen.rerender(board());
    expect(rings(palette.honey)).toEqual([]);
    expect(timing).not.toHaveBeenCalled();
    expect(playSound).not.toHaveBeenCalled();
    expect(haptic).not.toHaveBeenCalled();
    expect(announce).not.toHaveBeenCalled();
  },
  30_000, // Includes the first mount of the Expo renderer.
);

test("a backward step replaces the capture mark with both move endpoints, silently even after unmuting", async () => {
  jest.useFakeTimers();
  jest
    .spyOn(AccessibilityInfo, "isReduceMotionEnabled")
    .mockResolvedValue(false);
  const timing = jest.spyOn(Animated, "timing");
  const [move, capture] = learningActionScripts.repeatedJareIrmaan.actions;
  const moved = learningFixtures.repeatedJareFormed;
  const captured = after(moved, capture);
  await render(
    <Board
      {...props}
      state={captured}
      muted
      lastAction={null}
      replayCue={{ action: capture, jareLines: [] }}
    />,
  );
  expect(rings(palette.clay)).toEqual([at(capture.point)]);
  const cue = {
    action: move,
    jareLines: completedJareLines(moved.board, move.to, move.player),
  };
  await screen.rerender(
    <Board {...props} state={moved} lastAction={null} replayCue={cue} />,
  );
  expect(rings(palette.selected)).toEqual([at(move.from), at(move.to)]);
  expect(litLines()).toEqual([[at("O1"), at("O3")]]);
  expect(rings(palette.clay)).toEqual([]);
  expect(timing).not.toHaveBeenCalled();
  expect(playSound).not.toHaveBeenCalled();
  expect(haptic).not.toHaveBeenCalled();

  const forward = { nonce: 1, action: capture, formedJare: false };
  const next = (
    <Board
      {...props}
      state={captured}
      lastAction={forward}
      replayCue={{ action: capture, jareLines: [] }}
    />
  );
  await screen.rerender(next);
  await act(async () => jest.advanceTimersByTime(500));
  expect(timing).toHaveBeenCalledTimes(1);
  expect(jest.mocked(playSound).mock.calls).toEqual([["capture"]]);
  expect(jest.mocked(haptic).mock.calls).toEqual([["capture"]]);
  expect(rings(palette.clay)).toEqual([at(capture.point)]);
});

test("initial removal marks only the emptied socket and resignation clears that mark", async () => {
  const removal = { type: "removeInitial", player: "B", point: "O1" } as const;
  const removed = after(gameFixtures.initialRemoval, removal);
  await render(
    <Board
      {...props}
      state={removed}
      replayCue={{ action: removal, jareLines: [] }}
    />,
  );
  expect(rings(palette.clay)).toEqual([at(removal.point)]);
  const resign = { type: "resign", player: "A" } as const;
  await screen.rerender(
    <Board
      {...props}
      state={after(removed, resign)}
      replayCue={{ action: resign, jareLines: [] }}
    />,
  );
  expect(rings(palette.clay)).toEqual([]);
  expect(rings(palette.selected)).toEqual([]);
  expect(litLines()).toEqual([]);
});

test("Reduce Motion keeps both last-move endpoints visible and replaces an illegal shake with a stationary outline", async () => {
  jest.useFakeTimers();
  jest
    .spyOn(AccessibilityInfo, "isReduceMotionEnabled")
    .mockResolvedValue(true);
  const timing = jest.spyOn(Animated, "timing");
  const script = learningActionScripts.repeatedJareIrmaan;
  const live = { ...props, interactive: true, muted: true };
  await render(<Board {...live} state={script.initialState} />);
  const move = { action: script.actions[0], formedJare: true, nonce: 1 };
  const position = {
    ...live,
    state: learningFixtures.repeatedJareFormed,
    lastAction: move,
  };
  await screen.rerender(<Board {...position} invalidNonce={1} />);
  // A live game marks the last move in paper: blue means "selected" there.
  expect(rings(palette.paper)).toEqual([
    at(move.action.from),
    at(move.action.to),
  ]);
  expect(rings(palette.selected)).toEqual([]);
  expect(litLines()).toHaveLength(1);
  const warning = () =>
    screen.queryByTestId("board-invalid-outline", {
      includeHiddenElements: true,
    });
  expect(warning()).toHaveStyle({ opacity: 1 });
  await act(async () => jest.advanceTimersByTime(600));
  expect(warning()).toHaveStyle({ opacity: 0 });
  expect(rings(palette.paper)).toHaveLength(2);
  expect(timing).not.toHaveBeenCalled();
  await screen.rerender(
    <Board {...position} invalidNonce={1} lastAction={null} />,
  );
  expect(rings(palette.paper)).toEqual([]);
});

test("a live game keeps the last move marked until the next one, with motion on", async () => {
  const script = learningActionScripts.repeatedJareIrmaan;
  const live = { ...props, interactive: true, muted: true };
  await render(<Board {...live} state={script.initialState} />);
  expect(rings(palette.paper)).toEqual([]);
  const move = { action: script.actions[0], formedJare: true, nonce: 1 };
  const moved = learningFixtures.repeatedJareFormed;
  await screen.rerender(<Board {...live} state={moved} lastAction={move} />);
  expect(rings(palette.paper)).toEqual([
    at(move.action.from),
    at(move.action.to),
  ]);
  const capture = { action: script.actions[1], formedJare: false, nonce: 2 };
  if (capture.action.type !== "capture") throw new Error("expected a capture");
  await screen.rerender(
    <Board
      {...live}
      state={after(moved, capture.action)}
      lastAction={capture}
    />,
  );
  expect(rings(palette.paper)).toEqual([]);
  expect(rings(palette.clay)).toEqual([at(capture.action.point)]);
});

test("every coloured ring is drawn over a dark edge", async () => {
  const script = learningActionScripts.repeatedJareIrmaan;
  const move = script.actions[0];
  if (move.type !== "move") throw new Error("expected a move");
  // The mover's stone is selected: its ring and the legal points show.
  await render(
    <Board
      {...props}
      interactive
      state={script.initialState}
      selected={move.from}
    />,
  );
  const edge = "rgba(42, 26, 18, 0.6)";
  const selected = rings(palette.selected);
  expect(selected).toEqual([at(move.from)]);
  const legal = rings(palette.legal);
  expect(legal.length).toBeGreaterThan(0);
  for (const ring of [...selected, ...legal])
    expect(rings(edge)).toContainEqual(ring);
});

test("a jare pulses its connecting segment and all three points together once", async () => {
  jest.useFakeTimers();
  const timing = jest.spyOn(Animated, "timing");
  const line = ["O1", "O2", "O3"] as const;
  const glow = {
    size: props.size,
    perspective: props.perspective,
    lines: [line],
    reduced: false,
  };
  await render(<JareGlow {...glow} />);
  await screen.rerender(<JareGlow {...glow} nonce={1} />);
  const segments = screen.container.queryAll((node) => node.type === "skLine");
  expect(segments).toHaveLength(1);
  expect(segments[0].props).toMatchObject({
    p1: at("O1"),
    p2: at("O3"),
    color: palette.cream,
  });
  expect(rings(palette.cream)).toEqual(line.map(at));
  await screen.rerender(<JareGlow {...glow} nonce={1} />);
  expect(timing).toHaveBeenCalledTimes(1);
  await screen.rerender(<JareGlow {...glow} reduced nonce={2} />);
  expect(rings(palette.cream)).toEqual([]);
  expect(timing).toHaveBeenCalledTimes(1);
});
