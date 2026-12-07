import { Circle } from "@shopify/react-native-skia";
import { Glint, RoundBody, stoneSkin } from "./stoneArtwork";

export const luul = stoneSkin("luul", (dark) => (
  <>
    <RoundBody
      colors={
        dark
          ? ["#5F7FB4", "#14305C", "#050F20"]
          : ["#FFFFFF", "#F1EADF", "#C3B6A0"]
      }
      rim={dark ? "#050F20" : "#9E947F"}
    />
    <Glint pearl opacity={dark ? 0.22 : 0.55} />
    {dark ? (
      <Circle
        cx={0}
        cy={0}
        r={25}
        style="stroke"
        strokeWidth={5}
        color="#DCEBFF"
        opacity={0.8}
      />
    ) : (
      <Circle cx={0} cy={0} r={7.5} color="#0A1F3D" opacity={0.8} />
    )}
  </>
));
