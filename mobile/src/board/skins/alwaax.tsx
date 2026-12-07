import { BOARD_LINES, POINT_COORDS, SOCKET_RADIUS } from "@shaxda/board";
import {
  Circle,
  ColorMatrix,
  FractalNoise,
  Group,
  Path,
  RadialGradient,
  Rect,
  RoundedRect,
  rect,
  rrect,
  vec,
} from "@shopify/react-native-skia";
import { memo } from "react";
import type { BoardSkin } from "./types";

// Heerka 2: dark walnut with cream inlay, from the `Board-Ideas` artboard.
// The artboard draws an 820-unit tile around a 600-unit outer ring. Its frame
// is scaled to fill our 100-unit square (FRAME) and its lines and sockets to
// our ring (RING), so the inlay keeps the artboard's weight on any size.
export const alwaaxColors = {
  wood: ["#7B4F32", "#5F3B24", "#4B2C1A"],
  groove: "#2C190F",
  inlay: "#E6CDA0",
  socket: "#23130B",
} as const;

const FRAME = 8.55 / 110; // the 110-unit margin outside the ring → 8.55 here
const RING = 82.9 / 600;
const TILE = rrect(rect(0, 0, 100, 100), 78 * FRAME, 78 * FRAME);
const INSET = 34 * FRAME;
/** The artboard's 12-unit socket, never larger than the shared socket. */
export const ALWAAX_SOCKET = Math.min(12 * RING, SOCKET_RADIUS);
const INNER = rrect(
  rect(INSET, INSET, 100 - 2 * INSET, 100 - 2 * INSET),
  46 * FRAME,
  46 * FRAME,
);
// The artboard tile is 820 units across; ours is 100.
const ART_TO_UNIT = 820 / 100;
// The artboard's grain filter: brown ink whose alpha follows the noise. SVG
// filters work in linear RGB, so the ink (0.2, 0.1, 0.04) is converted to the
// sRGB that Skia blends in; left linear it would draw almost black.
// Skia's fractal noise has more contrast than the browser's feTurbulence at
// the same settings, so the alpha slope (artboard 1.9, -0.6) and the opacity
// (artboard 0.5) are lowered until the device render matches it by eye.
const GRAIN_OPACITY = 0.3;
const GRAIN_MATRIX = [
  0, 0, 0, 0, 0.485, 0, 0, 0, 0, 0.349, 0, 0, 0, 0, 0.221, 0.8, 0, 0, 0, -0.2,
];

/** Every board line as one path, so overlapping strokes do not darken. */
export const boardLinesPath = BOARD_LINES.map(({ a, b }) => {
  const [p, q] = [POINT_COORDS[a], POINT_COORDS[b]];
  return `M ${p.x} ${p.y} L ${q.x} ${q.y}`;
}).join(" ");

function AlwaaxSurface() {
  return (
    <>
      <RoundedRect rect={TILE}>
        <RadialGradient
          c={vec(42, 34)}
          r={80}
          colors={[...alwaaxColors.wood]}
          positions={[0, 0.6, 1]}
        />
      </RoundedRect>
      <Group clip={TILE} opacity={GRAIN_OPACITY} blendMode="multiply">
        <Rect x={0} y={0} width={100} height={100}>
          <FractalNoise
            freqX={0.003 * ART_TO_UNIT}
            freqY={0.16 * ART_TO_UNIT}
            octaves={3}
            seed={8}
          />
          <ColorMatrix matrix={GRAIN_MATRIX} />
        </Rect>
      </Group>
      <RoundedRect
        rect={INNER}
        style="stroke"
        strokeWidth={9 * FRAME}
        color={alwaaxColors.groove}
        opacity={0.5}
      />
      <RoundedRect
        rect={INNER}
        style="stroke"
        strokeWidth={3 * FRAME}
        color={alwaaxColors.inlay}
      />
      <Path
        path={boardLinesPath}
        style="stroke"
        strokeWidth={15 * RING}
        strokeJoin="round"
        strokeCap="round"
        color={alwaaxColors.groove}
        opacity={0.5}
      />
      <Path
        path={boardLinesPath}
        style="stroke"
        strokeWidth={8 * RING}
        strokeJoin="round"
        strokeCap="round"
        color={alwaaxColors.inlay}
      />
      {Object.values(POINT_COORDS).map(({ x, y }) => (
        <Group key={`${x}:${y}`}>
          <Circle cx={x} cy={y} r={ALWAAX_SOCKET} color={alwaaxColors.socket} />
          <Circle
            cx={x}
            cy={y}
            r={ALWAAX_SOCKET}
            style="stroke"
            strokeWidth={3 * RING}
            color={alwaaxColors.inlay}
          />
        </Group>
      ))}
    </>
  );
}

export const alwaax: BoardSkin = { id: "alwaax", Surface: memo(AlwaaxSurface) };
