// A Skia stand-in for tests that inspect the drawing tree: every drawing
// component becomes a named host element, and the geometry helpers return
// plain values. Use it as
// `jest.mock("@shopify/react-native-skia", () => jest.requireActual("./testing/skiaHosts").skiaHosts)`.
export const skiaHosts = {
  Blur: "skBlur",
  Canvas: "skCanvas",
  Circle: "skCircle",
  ColorMatrix: "skColorMatrix",
  DashPathEffect: "skDashPathEffect",
  DisplacementMap: "skDisplacementMap",
  FractalNoise: "skFractalNoise",
  Group: "skGroup",
  Line: "skLine",
  Oval: "skOval",
  Paint: "skPaint",
  Path2DPathEffect: "skPath2DPathEffect",
  Path: "skPath",
  RadialGradient: "skRadialGradient",
  Rect: "skRect",
  RoundedRect: "skRoundedRect",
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
