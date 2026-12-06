import {
  createInitialState,
  type GameState,
  type PointId,
} from "@shaxda/game-engine";
import { learningFixtures } from "@shaxda/shared";
import {
  act,
  fireEvent,
  render,
  renderHook,
} from "@testing-library/react-native";
import { State } from "react-native-gesture-handler";
import { Board, useBoardSelection } from "./index";
import { pointCenter } from "./geometry";
import { haptic } from "../feel";

// Gesture assertions exercise the native input surface. Skia primitives have
// their own rendering tests and do not participate in native hit testing.
jest.mock("@shopify/react-native-skia", () => ({
  Canvas: () => null,
  vec: (x: number, y: number) => ({ x, y }),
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
  withSpring: (n: number) => n,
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
    const to = pointCenter("O2", 300, perspective);
    await fireEvent(surface, "gestureHandlerStateChange", {
      nativeEvent: {
        state: State.ACTIVE,
        ...from,
        translationX: 0,
        translationY: 0,
      },
    });
    await fireEvent(surface, "gestureHandlerStateChange", {
      nativeEvent: {
        state: State.END,
        ...to,
        translationX: to.x - from.x,
        translationY: to.y - from.y,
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
    await fireEvent(surface, "gestureHandlerStateChange", {
      nativeEvent: {
        state: State.ACTIVE,
        ...from,
        translationX: 0,
        translationY: 0,
      },
    });
    await fireEvent(surface, "gestureHandlerStateChange", {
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
  await fireEvent(surface, "responderGrant", touch("I2"));
  expect(game.action).not.toHaveBeenCalled();
  await fireEvent(surface, "responderMove", touch("I3"));
  await fireEvent(surface, "responderRelease", touch("I2"));
  await fireEvent(surface, "responderGrant", touch("I2"));
  await fireEvent(surface, "responderTerminate");
  await fireEvent(surface, "responderRelease", touch("I2"));
  expect(game.action).not.toHaveBeenCalled();
  await fireEvent(surface, "responderGrant", touch("I2"));
  await fireEvent(surface, "responderRelease", touch("I2"));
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
