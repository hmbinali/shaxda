import {
  DashPathEffect,
  Path,
  Path2DPathEffect,
  RoundedRect,
  Skia,
} from "@shopify/react-native-skia";
import { memo } from "react";
import {
  Artwork,
  FRAME,
  Grid,
  insetFrame,
  RING,
  Sockets,
  TILE,
} from "./artboard";
import type { BoardSkin } from "./types";

export const dermoColors = {
  straw: "#B8975A",
  weftLight: "#EAD49B",
  weftDark: "#E2C788",
  warpDark: "#D2B36B",
  warpLight: "#DBBE78",
  red: "#A8402A",
  indigo: "#2B2F77",
  cream: "#F6E3C7",
  thread: "#3B2418",
} as const;

// Stamp the eight rounded strips of the 56-unit weave tile with four path
// effects. The oversized field covers partial tiles at the rounded edges.
const lattice = Skia.Matrix([56, 0, 0, 0, 56, 0, 0, 0, 1]);
const field = "M-150 -150H850V850H-150Z";
function strip(x: number, y: number, width: number, height: number) {
  return `M${x + 2} ${y} h${width - 4} q2 0 2 2 v${height - 4} q0 2 -2 2 h-${width - 4} q-2 0 -2 -2 v-${height - 4} q0 -2 2 -2Z`;
}
const weave = [
  {
    color: dermoColors.weftLight,
    path: strip(1, 1, 26, 12) + strip(29, 29, 26, 12),
  },
  {
    color: dermoColors.weftDark,
    path: strip(1, 15, 26, 12) + strip(29, 43, 26, 12),
  },
  {
    color: dermoColors.warpDark,
    path: strip(29, 1, 12, 26) + strip(1, 29, 12, 26),
  },
  {
    color: dermoColors.warpLight,
    path: strip(43, 1, 12, 26) + strip(15, 29, 12, 26),
  },
];
const rims = [
  { shape: insetFrame(22, 60), color: dermoColors.red, width: 18 },
  { shape: insetFrame(40, 44), color: dermoColors.indigo, width: 7 },
  { shape: insetFrame(50, 36), color: dermoColors.cream, width: 3 },
];
function DermoSurface() {
  return (
    <>
      <RoundedRect rect={TILE} color={dermoColors.straw} />
      <Artwork>
        {weave.map(({ color, path }) => (
          <Path key={color} path={field} color={color}>
            <Path2DPathEffect matrix={lattice} path={path} />
          </Path>
        ))}
      </Artwork>
      {rims.map(({ shape, color, width }) => (
        <RoundedRect
          key={color}
          rect={shape}
          style="stroke"
          color={color}
          strokeWidth={width * FRAME}
        />
      ))}
      <Grid width={12} opacity={0.22} color={dermoColors.thread} />
      <Grid width={8} color={dermoColors.thread}>
        <DashPathEffect intervals={[15 * RING, 15 * RING]} />
      </Grid>
      <Sockets color={dermoColors.thread} radius={8} />
    </>
  );
}
export const dermo: BoardSkin = { id: "dermo", Surface: memo(DermoSurface) };
