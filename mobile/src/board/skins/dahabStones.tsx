import { Circle, DashPathEffect } from "@shopify/react-native-skia";
import { Glint, RoundBody, stoneSkin } from "./stoneArtwork";

export const dahabStones = stoneSkin("dahab", (dark) => {
  const milling = dark ? "#1E242B" : "#8F6A1C";
  return (
    <>
      <RoundBody
        colors={
          dark
            ? ["#C9D0D8", "#7A8492", "#3A424D"]
            : ["#FFF0B8", "#E2B64C", "#8F6A1C"]
        }
        rim={dark ? "#262C34" : "#7A5A14"}
      />
      <Circle
        cx={0}
        cy={0}
        r={42}
        color={milling}
        style="stroke"
        strokeWidth={5}
        opacity={0.6}
      >
        <DashPathEffect intervals={[2, 3.2]} />
      </Circle>
      <Circle
        cx={0}
        cy={0}
        r={35}
        color={milling}
        style="stroke"
        strokeWidth={1.5}
        opacity={0.55}
      />
      <Glint opacity={0.3} />
      {dark ? (
        <Circle
          cx={0}
          cy={0}
          r={24}
          style="stroke"
          strokeWidth={6}
          color="#EEF1F4"
          opacity={0.9}
        />
      ) : (
        <Circle cx={0} cy={0} r={9} color="#6B4C0E" opacity={0.9} />
      )}
    </>
  );
});
