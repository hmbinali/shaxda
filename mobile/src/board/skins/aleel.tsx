import { Circle, Group, Oval, Path } from "@shopify/react-native-skia";
import { FaceGradient, stoneSkin } from "./stoneArtwork";

const ribs = [-10, -2, 6, 14, 22, 30]
  .map((y) => `M-5 ${y}h-10 M5 ${y}h10`)
  .join(" ");
const shell = { x: -34, y: -46, width: 68, height: 92 };

export const aleel = stoneSkin("aleel", (dark) => (
  <Group transform={[{ rotate: ((dark ? 12 : -14) * Math.PI) / 180 }]}>
    <Oval {...shell}>
      <FaceGradient
        bounds={[-34, -46, 68, 92]}
        colors={
          dark
            ? ["#D1A06A", "#8A5A33", "#4A2C17"]
            : ["#FFFFFF", "#F4EAD6", "#C9B48E"]
        }
      />
    </Oval>
    <Oval
      {...shell}
      color={dark ? "#3A2212" : "#A8946E"}
      style="stroke"
      strokeWidth={1.5}
    />
    <Path
      path={ribs}
      style="stroke"
      strokeWidth={2.5}
      strokeCap="round"
      color={dark ? "#F0D9B4" : "#8A6A45"}
      opacity={dark ? 0.75 : 1}
    />
    <Path
      path="M0 -16 Q8 10 0 38 Q-8 10 0 -16Z"
      color={dark ? "#2A160B" : "#5A3A22"}
    />
    {dark ? (
      <Circle
        cx={0}
        cy={-29}
        r={7.5}
        color="#F3E0C8"
        opacity={0.9}
        style="stroke"
        strokeWidth={3.5}
      />
    ) : (
      <Circle cx={0} cy={-30} r={6} color="#3B2418" opacity={0.85} />
    )}
  </Group>
));
