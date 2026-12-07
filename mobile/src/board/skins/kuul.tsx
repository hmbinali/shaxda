import { Circle } from "@shopify/react-native-skia";
import { Glint, RoundBody, stoneSkin } from "./stoneArtwork";

export const kuul = stoneSkin("kuul", (dark) => (
  <>
    <RoundBody
      colors={
        dark
          ? ["#D46A5A", "#8E2A22", "#4A0F0C"]
          : ["#FFFDF6", "#F3E6C8", "#CDB78A"]
      }
      rim={dark ? "#4A0F0C" : "#9C8455"}
    />
    {/* On the cream bead use the bore's dark ink for its dot. */}
    <Circle cx={0} cy={0} r={12} color={dark ? "#FFFFFF" : "#2A1A12"} />
    <Circle
      cx={0}
      cy={0}
      r={12}
      color="#2A1A12"
      opacity={0.5}
      style="stroke"
      strokeWidth={3}
    />
    <Glint opacity={dark ? 0.3 : 0.45} />
    {dark && (
      <Circle
        cx={0}
        cy={0}
        r={29}
        style="stroke"
        strokeWidth={6}
        color="#F6E3C7"
        opacity={0.9}
      />
    )}
  </>
));
