import { POINT_COORDS, SOCKET_RADIUS } from "@shaxda/board";
import { Blur, Path, Rect, RoundedRect, vec } from "@shopify/react-native-skia";
import { memo } from "react";
import {
  Artwork,
  broadVeins,
  Face,
  fineVeins,
  FRAME,
  Grid,
  insetFrame,
  RING,
} from "./artboard";
import type { BoardSkin } from "./types";

export const dahabColors = {
  marble: ["#34343A", "#19191C", "#0D0D0E"],
  vein: "#FFFFFF",
  brass: "#C8A04A",
  groove: "#000000",
  glint: "#F6E3A8",
} as const;
const outerBorder = insetFrame(26, 54);
const innerBorder = insetFrame(40, 42);
// A socket is an 18-unit square on its point. Limit its half-diagonal.
const halfSide = Math.min(9 * RING, SOCKET_RADIUS / Math.SQRT2);
function DahabSurface() {
  return (
    <>
      <Face
        colors={dahabColors.marble}
        cx={0.3}
        cy={0.2}
        radius={0.9}
        middle={0.5}
      />
      <Artwork>
        <Path
          path={broadVeins}
          style="stroke"
          strokeCap="round"
          color={dahabColors.vein}
          strokeWidth={8}
          opacity={0.09}
        >
          <Blur blur={3} />
        </Path>
        <Path
          path={fineVeins}
          style="stroke"
          strokeCap="round"
          color={dahabColors.brass}
          strokeWidth={2.5}
          opacity={0.38}
        />
      </Artwork>
      <RoundedRect
        rect={outerBorder}
        style="stroke"
        strokeWidth={3.5 * FRAME}
        color={dahabColors.brass}
      />
      <RoundedRect
        rect={innerBorder}
        style="stroke"
        strokeWidth={1.5 * FRAME}
        color={dahabColors.brass}
        opacity={0.7}
      />
      <Grid width={14} color={dahabColors.groove} opacity={0.5} />
      <Grid width={7} color={dahabColors.brass} />
      <Grid width={1.5} color={dahabColors.glint} opacity={0.65} />
      {Object.entries(POINT_COORDS).map(([id, { x, y }]) => (
        <Rect
          key={id}
          x={x - halfSide}
          y={y - halfSide}
          width={2 * halfSide}
          height={2 * halfSide}
          origin={vec(x, y)}
          transform={[{ rotate: Math.PI / 4 }]}
          color={dahabColors.brass}
        />
      ))}
    </>
  );
}
export const dahab: BoardSkin = { id: "dahab", Surface: memo(DahabSurface) };
