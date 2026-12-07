import { Path } from "@shopify/react-native-skia";
import { memo } from "react";
import { Face, FRAME, Grid, Sockets, Speckle } from "./artboard";
import type { BoardSkin } from "./types";

export const dheriColors = {
  clay: ["#E79368", "#C8643E", "#9C4325"],
  border: "#F8E6CB",
  incision: "#5E2413",
  slip: "#F9EAD2",
} as const;

// Nine painted teeth on each side. The valleys and peaks lie 48 and 20
// artboard units from the edge, within the narrower mobile frame.
const teeth = Array.from({ length: 19 }, (_, i) => ({
  along: 48 * FRAME + (i / 18) * (100 - 96 * FRAME),
  inset: (i % 2 === 0 ? 48 : 20) * FRAME,
}));
const border = [
  teeth.map(({ along, inset }) => [along, inset]),
  teeth.map(({ along, inset }) => [100 - inset, along]),
  teeth.map(({ along, inset }) => [100 - along, 100 - inset]),
  teeth.map(({ along, inset }) => [inset, 100 - along]),
]
  .map((side) => "M" + side.map((point) => point.join(" ")).join(" L"))
  .join(" ");

function DheriSurface() {
  return (
    <>
      <Face
        colors={dheriColors.clay}
        cx={0.4}
        cy={0.3}
        radius={0.9}
        middle={0.6}
      />
      <Speckle opacity={0.4} />
      <Path
        path={border}
        color={dheriColors.border}
        style="stroke"
        opacity={0.92}
        strokeWidth={5 * FRAME}
        strokeJoin="round"
        strokeCap="round"
      />
      <Grid color={dheriColors.incision} width={15} opacity={0.9} />
      <Grid color={dheriColors.slip} width={4.5} />
      <Sockets color={dheriColors.incision} radius={9} />
    </>
  );
}
export const dheri: BoardSkin = { id: "dheri", Surface: memo(DheriSurface) };
