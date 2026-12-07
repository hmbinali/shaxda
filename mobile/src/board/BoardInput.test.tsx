import {
  createInitialState,
  type GameState,
  type PointId,
} from "@shaxda/game-engine";
import { gameFixtures, learningFixtures } from "@shaxda/shared";
import {
  act,
  type RenderResult,
  render,
  renderHook,
} from "@testing-library/react-native";
import { Dimensions, StyleSheet } from "react-native";
import { withSpring } from "react-native-reanimated";
import { State } from "react-native-gesture-handler";
import { Board, useBoardSelection } from "./index";
import { pointCenter } from "./geometry";
import { palette } from "../theme/colors";
import { haptic, playSound } from "../feel";

// Preserve Skia paint order to check that the press ring covers the capture mark.
jest.mock("@shopify/react-native-skia", () => ({
  Canvas: "skCanvas",
  Circle: "skCircle",
  RoundedRect: "skRoundedRect",
  RadialGradient: "skRadialGradient",
  Line: "skLine",
  vec: (x: number, y: number) => ({ x, y }),
}));
jest.mock("../feel/useReducedMotion", () => ({
  useReducedMotion: () => false,
}));
jest.mock("../feel/sound", () => ({ preloadSounds: jest.fn() }));
jest.mock("../feel/preferences", () => ({ loadFeelPreferences: jest.fn() }));
jest.mock("../feel", () => ({ haptic: jest.fn(), playSound: jest.fn() }));
// Replace the native recognizer boundary only. The board still resolves its
// own hit tests, engine hints, press sequence, cancellations and selection.
jest.mock("react-native-gesture-handler", () => {
  const { cloneElement } = jest.requireActual("react");
  const { View } = jest.requireActual("react-native");
  type Event = {
    state: number;
    x: number;
    y: number;
    translationX: number;
    translationY: number;
  };
  type MockPanConfig = {
    onActivate: (e: Event) => void;
    onDeactivate: (e: Event & { canceled: boolean }) => void;
  };
  return {
    State: { ACTIVE: 4, END: 5, CANCELLED: 3, FAILED: 1 },
    GestureHandlerRootView: View,
    usePanGesture: (config: MockPanConfig) => config,
    GestureDetector: ({
      children,
      gesture,
    }: {
      children: React.ReactElement;
      gesture: MockPanConfig;
    }) =>
      cloneElement(children, {
        onGestureHandlerStateChange: ({
          nativeEvent: e,
        }: {
          nativeEvent: Event;
        }) =>
          e.state === 4
            ? gesture.onActivate(e)
            : gesture.onDeactivate({ ...e, canceled: e.state !== 5 }),
      }),
  };
});
jest.mock("react-native-reanimated", () => ({
  __esModule: true,
  default: { View: jest.requireActual("react-native").View },
  useSharedValue: (value: number) =>
    jest.requireActual("react").useRef({
      get: () => value,
      set: (next: number) => {
        value = next;
      },
    }).current,
  useAnimatedStyle: (make: () => unknown) => make(),
  cancelAnimation: jest.fn(),
  withTiming: (n: number) => n,
  withSpring: jest.fn((n: number) => n),
}));
jest.mock("react-native-worklets", () => ({
  scheduleOnRN: (fn: (...args: unknown[]) => void, ...args: unknown[]) =>
    fn(...args),
}));

// Load the recognizer with its native boundaries mocked before timing input.
jest.requireActual("./MovementInput");
const move = learningFixtures.legalMovement;
function setup(
  state: GameState = move,
  perspective: "A" | "B" = "A",
  muted = false,
) {
  const points = jest.fn();
  const action = jest.fn();
  function Game() {
    const selection = useBoardSelection(state, { onAction: action });
    return (
      <Board
        {...selection}
        size={300}
        state={state}
        perspective={perspective}
        interactive
        muted={muted}
        onPointPress={(p) => {
          points(p);
          selection.onPointPress(p);
        }}
      />
    );
  }
  return { points, action, screen: render(<Game />) };
}

// Invoke the responder boundary with a real event. fireEvent probes
// onStartShouldSetResponder without passing the native touch coordinates.
async function dispatch(
  surface: ReturnType<RenderResult["getByTestId"]>,
  name: string,
  event?: unknown,
) {
  const handler = "on" + name[0].toUpperCase() + name.slice(1);
  await act(async () => {
    surface.props[handler](event);
  });
}

beforeEach(() => jest.clearAllMocks());

test.each(["A", "B"] as const)(
  "a drag from perspective %s emits the two taps and a legal action",
  async (perspective) => {
    const game = setup(move, perspective);
    const screen = await game.screen;
    const surface = screen.getByTestId("board-touch-surface", {
      includeHiddenElements: true,
    });
    const from = pointCenter("O1", 300, perspective);
    const finger = { x: from.x + 2, y: from.y - 12 };
    const center = pointCenter("O2", 300, perspective);
    const to = { x: center.x + 19, y: center.y };
    await dispatch(surface, "gestureHandlerStateChange", {
      nativeEvent: {
        state: State.ACTIVE,
        ...finger,
        translationX: 0,
        translationY: 0,
      },
    });
    const sprite = screen.getByTestId("board-drag-stone", {
      includeHiddenElements: true,
    });
    const lifted = StyleSheet.flatten(sprite.props.style);
    const pad = lifted.width / 2;
    expect(lifted.opacity).toBe(1);
    expect(lifted.transform).toEqual([
      { translateX: finger.x - pad },
      { translateY: finger.y - pad - 10 },
      { scale: 1.08 },
    ]);
    await dispatch(surface, "gestureHandlerStateChange", {
      nativeEvent: {
        state: State.END,
        ...to,
        translationX: to.x - finger.x,
        translationY: to.y - finger.y,
      },
    });
    expect(game.points.mock.calls).toEqual([["O1"], ["O2"]]);
    expect(game.action).toHaveBeenCalledWith({
      type: "move",
      player: "A",
      from: "O1",
      to: "O2",
    });
  },
  // The first full Expo renderer mount is part of this integration test.
  30_000,
);

test.each([
  ["M1", State.END, true],
  [null, State.END, true],
  ["O2", State.CANCELLED, false],
] as const)(
  "drop at %s in recognizer state %i leaves the position intact",
  async (destination, end, warning) => {
    const game = setup();
    const screen = await game.screen;
    const surface = screen.getByTestId("board-touch-surface", {
      includeHiddenElements: true,
    });
    const from = pointCenter("O1", 300, "A");
    const to = destination
      ? pointCenter(destination, 300, "A")
      : { x: 150, y: 150 };
    await dispatch(surface, "gestureHandlerStateChange", {
      nativeEvent: {
        state: State.ACTIVE,
        ...from,
        translationX: 0,
        translationY: 0,
      },
    });
    await dispatch(surface, "gestureHandlerStateChange", {
      nativeEvent: {
        state: end,
        ...to,
        translationX: to.x - from.x,
        translationY: to.y - from.y,
      },
    });
    expect(game.points.mock.calls).toEqual([["O1"]]);
    expect(game.action).not.toHaveBeenCalled();
    expect(
      jest.mocked(haptic).mock.calls.some(([event]) => event === "invalid"),
    ).toBe(warning);
  },
);

test("an illegal release springs both axes back, even with feedback muted", async () => {
  const game = setup(move, "B", true);
  const screen = await game.screen;
  const surface = screen.getByTestId("board-touch-surface", {
    includeHiddenElements: true,
  });
  const from = pointCenter("O1", 300, "B");
  await dispatch(surface, "gestureHandlerStateChange", {
    nativeEvent: {
      state: State.ACTIVE,
      ...from,
      translationX: 0,
      translationY: 0,
    },
  });
  await dispatch(surface, "gestureHandlerStateChange", {
    nativeEvent: {
      state: State.END,
      x: 150,
      y: 150,
      translationX: 150 - from.x,
      translationY: 150 - from.y,
    },
  });
  expect(withSpring).toHaveBeenCalledWith(
    from.x,
    expect.objectContaining({ dampingRatio: 0.78 }),
  );
  expect(withSpring).toHaveBeenCalledWith(
    from.y,
    expect.objectContaining({ dampingRatio: 0.78 }),
  );
  expect(game.action).not.toHaveBeenCalled();
  expect(haptic).not.toHaveBeenCalled();
  expect(playSound).not.toHaveBeenCalled();
});

test("placement yields both window edges and never commits a second-finger touch", async () => {
  const game = setup(createInitialState("A"));
  const screen = await game.screen;
  const surface = screen.getByTestId("board-touch-surface", {
    includeHiddenElements: true,
  });
  const { x, y } = pointCenter("O1", 300, "A");
  const touch = (pageX: number, touches = [{}]) => ({
    nativeEvent: { locationX: x, locationY: y, pageX, touches },
  });
  for (const edge of [5, Dimensions.get("window").width - 5]) {
    expect(surface.props.onStartShouldSetResponder(touch(edge))).toBe(false);
    await dispatch(surface, "responderGrant", touch(edge));
    await dispatch(surface, "responderRelease", touch(edge));
  }
  await dispatch(surface, "responderGrant", touch(80));
  await dispatch(surface, "responderStart", touch(80, [{}, {}]));
  await dispatch(surface, "responderRelease", touch(80));
  expect(game.action).not.toHaveBeenCalled();
});

test("touch commits only on release, and scrolling or termination cancels a placement", async () => {
  const game = setup(createInitialState("A"));
  const screen = await game.screen;
  const surface = screen.getByTestId("board-touch-surface", {
    includeHiddenElements: true,
  });
  const touch = (point: PointId) => {
    const { x, y } = pointCenter(point, 300, "A");
    return { nativeEvent: { locationX: x, locationY: y, touches: [{}] } };
  };
  await dispatch(surface, "responderGrant", touch("I2"));
  expect(game.action).not.toHaveBeenCalled();
  await dispatch(surface, "responderMove", touch("I3"));
  await dispatch(surface, "responderRelease", touch("I2"));
  await dispatch(surface, "responderGrant", touch("I2"));
  await dispatch(surface, "responderTerminate");
  await dispatch(surface, "responderRelease", touch("I2"));
  expect(game.action).not.toHaveBeenCalled();
  await dispatch(surface, "responderGrant", touch("I2"));
  await dispatch(surface, "responderRelease", touch("I2"));
  expect(game.action).toHaveBeenCalledWith({
    type: "place",
    player: "A",
    point: "I2",
  });
});

test("lift and release delivered in one batch use the updated source", async () => {
  const onAction = jest.fn();
  const { result } = await renderHook(() =>
    useBoardSelection(move, { onAction }),
  );
  await act(async () => {
    result.current.onPointPress("O1");
    result.current.onPointPress("O2");
  });
  expect(onAction.mock.calls).toEqual([
    [{ type: "move", player: "A", from: "O1", to: "O2" }],
  ]);
});

test.each([
  ["place", createInitialState("A"), "I2"],
  ["capture", gameFixtures.capturePending, "O5"],
] as const)(
  "%s paints the touched point above its previous mark until release",
  async (action, state, id) => {
    const game = setup(state);
    const screen = await game.screen;
    const surface = screen.getByTestId("board-touch-surface", {
      includeHiddenElements: true,
    });
    const { x, y } = pointCenter(id, 300, "A");
    const finger = {
      nativeEvent: { locationX: x, locationY: y, pageX: x, touches: [{}] },
    };
    const topColor = () =>
      screen.container
        .queryAll(
          (node) =>
            node.type === "skCircle" &&
            node.props.cx === x &&
            node.props.cy === y,
        )
        .at(-1)?.props.color;
    const resting = topColor();
    await dispatch(surface, "responderGrant", finger);
    expect(topColor()).toBe(palette.selected);
    expect(game.action).not.toHaveBeenCalled();
    await dispatch(surface, "responderRelease", finger);
    expect(game.action).toHaveBeenCalledWith({
      type: action,
      point: id,
      player: "A",
    });
    expect(topColor()).toBe(resting);
  },
);
