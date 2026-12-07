import { POINT_COORDS, SOCKET_RADIUS } from "@shaxda/board";
import {
  Circle,
  ColorMatrix,
  FractalNoise,
  Group,
  Path,
  RadialGradient,
  RoundedRect,
  rect,
  rrect,
  vec,
  type SkRRect,
} from "@shopify/react-native-skia";
import type { ReactNode } from "react";
import { boardLinesPath } from "./alwaax";

// Board-Ideas uses (-60,-60)..(760,760). Full-face decoration fills the tile;
// borders fit the 110-unit margin and gameplay marks fit the 600-unit ring,
// as on Alwaax. All point centres come from the shared board layout.
export const ART = 100 / 820;
export const FRAME = 8.55 / 110;
export const RING = 82.9 / 600;
const artTransform = [{ scale: ART }, { translateX: 60 }, { translateY: 60 }];
export function insetFrame(margin: number, radius: number) {
  const inset = margin * FRAME;
  return rrect(
    rect(inset, inset, 100 - 2 * inset, 100 - 2 * inset),
    radius * FRAME,
    radius * FRAME,
  );
}
export const TILE = insetFrame(0, 78);

export function Face({
  colors,
  cx,
  cy,
  radius,
  middle,
  shape = TILE,
}: {
  colors: readonly string[];
  cx: number;
  cy: number;
  radius: number;
  middle: number;
  shape?: SkRRect;
}) {
  const { x, y, width } = shape.rect;
  return (
    <RoundedRect rect={shape}>
      <RadialGradient
        c={vec(x + cx * width, y + cy * width)}
        r={radius * width}
        colors={[...colors]}
        positions={[0, middle, 1]}
      />
    </RoundedRect>
  );
}

export function Grid({
  color,
  width,
  opacity = 1,
  children,
}: {
  color: string;
  width: number;
  opacity?: number;
  children?: ReactNode;
}) {
  return (
    <Path
      path={boardLinesPath}
      style="stroke"
      strokeJoin="round"
      strokeCap="round"
      strokeWidth={width * RING}
      color={color}
      opacity={opacity}
    >
      {children}
    </Path>
  );
}

export function Sockets({ radius, color }: { radius: number; color: string }) {
  const r = Math.min(radius * RING, SOCKET_RADIUS);
  return (
    <>
      {Object.entries(POINT_COORDS).map(([id, { x, y }]) => (
        <Circle key={id} cx={x} cy={y} r={r} color={color} />
      ))}
    </>
  );
}

// SVG filters specify ink in linear RGB. Skia's paint uses sRGB, and its
// colour matrix replaces the paint alpha. Apply the SVG layer opacity to
// the output alpha row so even filtered chalk dust stays translucent.
export function noiseInk(
  rgb: readonly [number, number, number],
  gain: number,
  bias: number,
  opacity: number,
) {
  const [r, g, b] = rgb.map((c) =>
    c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055,
  );
  return [
    0,
    0,
    0,
    0,
    r,
    0,
    0,
    0,
    0,
    g,
    0,
    0,
    0,
    0,
    b,
    gain * opacity,
    0,
    0,
    0,
    bias * opacity,
  ];
}
export function Speckle({ opacity }: { opacity: number }) {
  return (
    <RoundedRect rect={TILE}>
      <FractalNoise freqX={0.9 / ART} freqY={0.9 / ART} octaves={2} seed={5} />
      <ColorMatrix matrix={noiseInk([0.35, 0.22, 0.1], 2.4, -1.25, opacity)} />
    </RoundedRect>
  );
}

// Both marble boards use the same seven veins, in the original SVG coordinates.
export const broadVeins = [
  "M-60 130 C120 190 210 60 380 210 S620 390 760 300",
  "M-60 560 C110 480 250 640 430 540 S650 610 760 720",
  "M210 -60 C270 90 170 210 300 330 S330 560 250 760",
  "M560 -60 C520 60 640 150 600 300",
].join(" ");
export const fineVeins = [
  "M-60 250 C80 230 150 330 300 300 S520 180 760 210",
  "M100 760 C160 640 320 700 380 600 S560 470 760 520",
  "M420 -60 C380 40 470 120 440 220",
].join(" ");

export function Artwork({ children }: { children: ReactNode }) {
  return (
    <Group clip={TILE}>
      <Group transform={artTransform}>{children}</Group>
    </Group>
  );
}
