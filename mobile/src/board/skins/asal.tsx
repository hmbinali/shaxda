import { BOARD_LINES, POINT_COORDS, SOCKET_RADIUS } from "@shaxda/board";
import {
  Circle,
  Group,
  Line,
  Path,
  RadialGradient,
  RoundedRect,
  rrect,
  rect,
  vec,
} from "@shopify/react-native-skia";
import { memo } from "react";
import type { BoardSkin } from "./types";

// Heerka 1: the board on shaxda.app today, from `Board-Web` and
// web/src/lib/components/Board.svelte, in the same viewBox units.
export const asalColors = {
  frameOuter: "#3D2013",
  frameMid: "#5C361F",
  frameLight: "#7E4A25",
  surface: ["#F6E3C7", "#D7AA78", "#A86638"],
  vignette: "#4B2714",
  grain: "#4A2714",
  ink: "#332016",
  cream: "#F8F1E8",
} as const;

const FACE = { x: 3.8, size: 92.4, r: 3 };
const GRAIN_TILE = 18;
const GRAIN_CURVES = [
  "M -3 2 C 2 0, 8 4, 20 1",
  "M -2 5 C 5 3, 12 8, 21 4",
  "M -1 10 C 4 8, 11 13, 20 9",
  "M -4 14 C 3 12, 9 17, 20 13",
  "M 1 17 C 7 16, 13 19, 21 16",
];

/** The web's 18-unit wood-grain pattern, tiled once over the face. */
export function asalGrainPath(): string {
  const parts: string[] = [];
  for (let y = 0; y < 100; y += GRAIN_TILE)
    for (let x = 0; x < 100; x += GRAIN_TILE)
      for (const curve of GRAIN_CURVES)
        parts.push(
          curve.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, px, py) =>
            [Number(px) + x, Number(py) + y].join(" "),
          ),
        );
  return parts.join(" ");
}
const grain = asalGrainPath();

function AsalSurface() {
  const face = rrect(
    rect(FACE.x, FACE.x, FACE.size, FACE.size),
    FACE.r,
    FACE.r,
  );
  return (
    <>
      <RoundedRect
        x={0.7}
        y={0.7}
        width={98.6}
        height={98.6}
        r={5.4}
        color={asalColors.frameOuter}
      />
      <RoundedRect
        x={2.1}
        y={2.1}
        width={95.8}
        height={95.8}
        r={4.25}
        color={asalColors.frameMid}
      />
      <RoundedRect
        x={3}
        y={3}
        width={94}
        height={94}
        r={3.6}
        color={asalColors.frameLight}
      />
      <RoundedRect rect={face}>
        <RadialGradient
          c={vec(50, FACE.x + 0.45 * FACE.size)}
          r={0.72 * FACE.size}
          colors={[...asalColors.surface]}
          positions={[0, 0.58, 1]}
        />
      </RoundedRect>
      <Group clip={face} opacity={0.55}>
        <Path
          path={grain}
          style="stroke"
          strokeWidth={0.34}
          strokeCap="round"
          color={asalColors.grain}
          opacity={0.22}
        />
      </Group>
      <RoundedRect rect={face}>
        <RadialGradient
          c={vec(50, 50)}
          r={0.68 * FACE.size}
          colors={[
            asalColors.vignette + "00",
            asalColors.vignette + "00",
            asalColors.vignette + "3D",
          ]}
          positions={[0, 0.62, 1]}
        />
      </RoundedRect>
      <RoundedRect
        x={3.4}
        y={3.4}
        width={93.2}
        height={93.2}
        r={3.35}
        style="stroke"
        strokeWidth={0.5}
        color={asalColors.ink}
        opacity={0.3}
      />
      <RoundedRect
        x={4.3}
        y={4.3}
        width={91.4}
        height={91.4}
        r={2.55}
        style="stroke"
        strokeWidth={0.35}
        color={asalColors.cream}
        opacity={0.22}
      />
      {/* The web's carved gradient paints nothing on a zero-width line, so
          only the dark groove shows there. Match what players see. */}
      {BOARD_LINES.map(({ a, b }) => (
        <Line
          key={`${a}-${b}`}
          p1={vec(POINT_COORDS[a].x, POINT_COORDS[a].y)}
          p2={vec(POINT_COORDS[b].x, POINT_COORDS[b].y)}
          color={asalColors.ink}
          opacity={0.38}
          strokeWidth={2.65}
          strokeCap="round"
        />
      ))}
      {Object.values(POINT_COORDS).map(({ x, y }) => (
        <Group key={`${x}:${y}`}>
          <Circle
            cx={x}
            cy={y}
            r={SOCKET_RADIUS}
            color={asalColors.ink}
            opacity={0.16}
          />
          <Circle
            cx={x}
            cy={y}
            r={SOCKET_RADIUS}
            style="stroke"
            strokeWidth={0.55}
            color={asalColors.cream}
            opacity={0.25}
          />
        </Group>
      ))}
    </>
  );
}

export const asal: BoardSkin = { id: "asal", Surface: memo(AsalSurface) };
