// Skia draws natively; tests check the board's props, taps and labels.
jest.mock("@shopify/react-native-skia", () => {
  const Stub = () => null;
  return {
    Canvas: ({ children }: { children?: unknown }) => children ?? null,
    Circle: Stub,
    Line: Stub,
    RoundedRect: Stub,
    vec: (x: number, y: number) => ({ x, y }),
  };
});
jest.mock("expo-haptics");
