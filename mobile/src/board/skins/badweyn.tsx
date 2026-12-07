import { Group, Path } from "@shopify/react-native-skia";
import { memo } from "react";
import { Artwork, Face, Grid, insetFrame, Sockets } from "./artboard";
import type { BoardSkin } from "./types";

export const badweynColors = {
  sea: ["#63B3C6", "#2F8098", "#1B5A70"],
  foam: "#FFFFFF",
  groove: "#0C3A4C",
  glint: "#A9E2EF",
  socket: "#E6F7FB",
} as const;
const insideRim = insetFrame(72, 0);
const waves = Array.from(
  { length: 9 },
  (_, row) =>
    `M${row % 2 === 0 ? -110 : -59} ${-10 + row * 96} ` +
    "q51 -24 102 0 t102 0 ".repeat(5),
).join(" ");

function BadweynSurface() {
  return (
    <>
      <Face
        colors={badweynColors.sea}
        cx={0.38}
        cy={0.28}
        radius={0.95}
        middle={0.55}
      />
      <Group clip={insideRim} invertClip>
        <Artwork>
          <Path
            path={waves}
            style="stroke"
            color={badweynColors.foam}
            strokeWidth={6}
            strokeCap="round"
            opacity={0.2}
          />
        </Artwork>
      </Group>
      <Grid width={9} color={badweynColors.groove} />
      <Grid width={2} color={badweynColors.glint} opacity={0.6} />
      <Sockets radius={9} color={badweynColors.socket} />
    </>
  );
}
export const badweyn: BoardSkin = {
  id: "badweyn",
  Surface: memo(BadweynSurface),
};
