import {
  Blur,
  Group,
  Paint,
  Path,
  RoundedRect,
} from "@shopify/react-native-skia";
import { memo } from "react";
import {
  Artwork,
  broadVeins,
  Face,
  fineVeins,
  FRAME,
  Grid,
  insetFrame,
  Sockets,
  TILE,
} from "./artboard";
import type { BoardSkin } from "./types";

export const marmarColors = {
  marble: ["#FFFFFF", "#F4F1EB", "#DDD7CC"],
  edge: "#D9D2C5",
  vein: "#9C968B",
  gold: "#B08A34",
  groove: "#8A6820",
  inlay: "#E9CD7C",
} as const;
const border = insetFrame(30, 50);
function MarmarSurface() {
  return (
    <>
      <Face
        colors={marmarColors.marble}
        cx={0.4}
        cy={0.3}
        radius={0.9}
        middle={0.6}
      />
      <RoundedRect
        rect={TILE}
        style="stroke"
        strokeWidth={3 * FRAME}
        color={marmarColors.edge}
      />
      <Artwork>
        <Group
          layer={
            <Paint>
              <Blur blur={3} />
            </Paint>
          }
          style="stroke"
          strokeCap="round"
          color={marmarColors.vein}
        >
          <Path path={broadVeins} strokeWidth={7} opacity={0.5} />
          <Path path={fineVeins} strokeWidth={3} opacity={0.35} />
        </Group>
      </Artwork>
      <RoundedRect
        rect={border}
        style="stroke"
        color={marmarColors.gold}
        strokeWidth={3.5 * FRAME}
      />
      <Grid width={8} color={marmarColors.groove} />
      <Grid width={3.5} color={marmarColors.inlay} />
      <Sockets radius={9} color={marmarColors.gold} />
    </>
  );
}
export const marmar: BoardSkin = { id: "marmar", Surface: memo(MarmarSurface) };
