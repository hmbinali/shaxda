import { Circle, Path } from "@shopify/react-native-skia";
import { RoundBody, stoneSkin } from "./stoneArtwork";

export const quraarad = stoneSkin("quraarad", (dark) => (
  <>
    <RoundBody
      colors={
        dark
          ? ["#7FE0D2", "#17877A", "#073F3A"]
          : ["#FFE3A1", "#E79A25", "#93540A"]
      }
      rim={dark ? "#073F3A" : "#93540A"}
      opacity={0.9}
    />
    <Path
      path="M-30 -14 A33 33 0 0 1 -8 -32"
      style="stroke"
      strokeWidth={6}
      strokeCap="round"
      color="#FFFFFF"
      opacity={0.9}
    />
    <Circle cx={22} cy={24} r={3} color="#FFFFFF" opacity={0.7} />
    {dark ? (
      <Circle
        cx={0}
        cy={0}
        r={26}
        style="stroke"
        strokeWidth={5.5}
        color="#E6FFFB"
        opacity={0.85}
      />
    ) : (
      <Circle cx={0} cy={0} r={8.5} color="#5A3305" opacity={0.8} />
    )}
  </>
));
