import {
  ColorMatrix,
  DisplacementMap,
  FractalNoise,
  RoundedRect,
} from "@shopify/react-native-skia";
import { memo } from "react";
import {
  ART,
  Face,
  FRAME,
  Grid,
  insetFrame,
  noiseInk,
  RING,
  Sockets,
  TILE,
} from "./artboard";
import type { BoardSkin } from "./types";

export const sabuuradColors = {
  wood: ["#F0D5A8", "#D2A566", "#A97838"],
  slate: ["#3F7A69", "#2F6052", "#22483D"],
  edge: "#123026",
  chalk: "#F6F3EA",
} as const;
const SLATE = insetFrame(26, 50);
const woodGrain = noiseInk([0.2, 0.1, 0.04], 1.9, -0.6, 0.35);
const chalkDust = noiseInk([1, 1, 1], 1.5, -0.62, 0.16);
function SabuuradSurface() {
  return (
    <>
      <Face
        colors={sabuuradColors.wood}
        cx={0.5}
        cy={0.45}
        radius={0.8}
        middle={0.6}
      />
      <RoundedRect rect={TILE} blendMode="multiply">
        <FractalNoise
          freqX={0.003 / ART}
          freqY={0.16 / ART}
          octaves={3}
          seed={8}
        />
        <ColorMatrix matrix={woodGrain} />
      </RoundedRect>
      <Face
        shape={SLATE}
        colors={sabuuradColors.slate}
        cx={0.42}
        cy={0.32}
        radius={0.9}
        middle={0.6}
      />
      <RoundedRect rect={SLATE}>
        <FractalNoise
          freqX={0.011 / ART}
          freqY={0.011 / ART}
          octaves={3}
          seed={11}
        />
        <ColorMatrix matrix={chalkDust} />
      </RoundedRect>
      <RoundedRect
        rect={SLATE}
        style="stroke"
        strokeWidth={5 * FRAME}
        color={sabuuradColors.edge}
        opacity={0.5}
      />
      <Grid color={sabuuradColors.chalk} width={7} opacity={0.94}>
        <DisplacementMap channelX="r" channelY="g" scale={6 * RING}>
          <FractalNoise
            freqX={0.55 / ART}
            freqY={0.55 / ART}
            octaves={2}
            seed={2}
          />
        </DisplacementMap>
      </Grid>
      <Sockets radius={8} color={sabuuradColors.chalk} />
    </>
  );
}
export const sabuurad: BoardSkin = {
  id: "sabuurad",
  Surface: memo(SabuuradSurface),
};
