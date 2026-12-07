import {
  DisplacementMap,
  FractalNoise,
  Group,
  Paint,
} from "@shopify/react-native-skia";
import { memo } from "react";
import { ART, Face, Grid, RING, Sockets, Speckle } from "./artboard";
import type { BoardSkin } from "./types";

export const bacaadColors = {
  sand: ["#F6E9CB", "#E6D0A2", "#CFB37E"],
  groove: "#A8864C",
  lip: "#FFF9E6",
  socket: "#9C7A42",
} as const;

function BacaadSurface() {
  return (
    <>
      <Face
        colors={bacaadColors.sand}
        cx={0.4}
        cy={0.3}
        radius={0.9}
        middle={0.6}
      />
      <Speckle opacity={0.55} />
      <Group
        layer={
          <Paint>
            <DisplacementMap channelX="r" channelY="g" scale={11 * RING}>
              <FractalNoise
                freqX={0.03 / ART}
                freqY={0.03 / ART}
                octaves={2}
                seed={3}
              />
            </DisplacementMap>
          </Paint>
        }
      >
        <Grid color={bacaadColors.groove} width={18} />
        <Group transform={[{ translateX: 4 * RING }, { translateY: 5 * RING }]}>
          <Grid color={bacaadColors.lip} opacity={0.7} width={3.5} />
        </Group>
      </Group>
      <Sockets radius={13} color={bacaadColors.socket} />
    </>
  );
}
export const bacaad: BoardSkin = { id: "bacaad", Surface: memo(BacaadSurface) };
