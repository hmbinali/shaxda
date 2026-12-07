// Skia draws natively; tests check the board's props, taps and labels.
jest.mock("@shopify/react-native-skia", () => {
  const Stub = () => null;
  return {
    Blur: Stub,
    Canvas: ({ children }: { children?: unknown }) => children ?? null,
    Circle: Stub,
    ColorMatrix: Stub,
    DashPathEffect: Stub,
    DisplacementMap: Stub,
    FractalNoise: Stub,
    Group: ({ children }: { children?: unknown }) => children ?? null,
    Line: Stub,
    Oval: Stub,
    Paint: Stub,
    Path2DPathEffect: Stub,
    Path: Stub,
    RadialGradient: Stub,
    Rect: Stub,
    RoundedRect: Stub,
    Skia: { Matrix: (values: number[]) => values },
    rect: (x: number, y: number, width: number, height: number) => ({
      x,
      y,
      width,
      height,
    }),
    rrect: (rect: object, rx: number, ry: number) => ({ rect, rx, ry }),
    vec: (x: number, y: number) => ({ x, y }),
  };
});
jest.mock("expo-haptics");

// Board drag and motion run on native worklets. Screen tests use plain values;
// a test that needs finer control mocks these again itself.
jest.mock("react-native-worklets", () => ({
  scheduleOnRN: (fn: (...args: unknown[]) => void, ...args: unknown[]) =>
    fn(...args),
}));
jest.mock("react-native-reanimated", () => {
  const { useRef } = jest.requireActual("react");
  const { View } = jest.requireActual("react-native");
  return {
    __esModule: true,
    default: { View },
    useSharedValue: (value: unknown) =>
      useRef({
        value,
        get() {
          return this.value;
        },
        set(next: unknown) {
          this.value = next;
        },
      }).current,
    useAnimatedStyle: (make: () => unknown) => make(),
    useReducedMotion: () => false,
    cancelAnimation: jest.fn(),
    withTiming: (value: unknown) => value,
    withSpring: (value: unknown) => value,
    withSequence: (...values: unknown[]) => values[values.length - 1],
    withDelay: (_: number, value: unknown) => value,
    Easing: { out: (f: unknown) => f, cubic: (t: number) => t },
  };
});
jest.mock("react-native-gesture-handler", () => {
  const { View } = jest.requireActual("react-native");
  return {
    State: {
      UNDETERMINED: 0,
      FAILED: 1,
      BEGAN: 2,
      CANCELLED: 3,
      ACTIVE: 4,
      END: 5,
    },
    GestureHandlerRootView: View,
    GestureDetector: ({ children }: { children: unknown }) => children,
    GestureStateManager: {
      fail: jest.fn(),
      activate: jest.fn(),
      end: jest.fn(),
    },
    usePanGesture: (config: unknown) => config,
  };
});
