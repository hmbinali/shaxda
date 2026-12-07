import { Circle } from "@shopify/react-native-skia";
import { RoundBody, stoneSkin } from "./stoneArtwork";

export const dhoobo = stoneSkin("dhoobo", (dark) => (
  <>
    <RoundBody
      colors={
        dark
          ? ["#F0A07E", "#C4583A", "#7E2F19"]
          : ["#FFFDF6", "#F3E6C8", "#CDB78A"]
      }
      rim={dark ? "#6E2A16" : "#9C8455"}
    />
    {/* The offset strokes give both clay impressions a carved lip. The
      innermost marks use the opaque pigments at playing size. */}
    {dark ? (
      <>
        <Circle
          cx={0}
          cy={0}
          r={26}
          style="stroke"
          strokeWidth={7}
          color="#5E2413"
          opacity={0.6}
        />
        <Circle
          cx={0}
          cy={-1}
          r={26}
          style="stroke"
          strokeWidth={3.5}
          color="#FBD3C0"
        />
      </>
    ) : (
      <>
        <Circle cx={0} cy={0} r={12} color="#8A7446" />
        <Circle
          cx={-1.5}
          cy={-2}
          r={12}
          style="stroke"
          strokeWidth={1.5}
          color="#6E5A30"
          opacity={0.6}
        />
      </>
    )}
  </>
));
