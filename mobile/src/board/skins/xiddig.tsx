import { Circle, Group, Path } from "@shopify/react-native-skia";
import { RoundBody, stoneSkin } from "./stoneArtwork";

const star =
  "M0 -16 L4.2 -4.8 16.2 -4.3 6.8 3.2 10 14.8 0 8.2 -10 14.8 -6.8 3.2 -16.2 -4.3 -4.2 -4.8Z";
const craters = [
  [-24, -16, 7],
  [25, 12, 6],
  [-12, 28, 5],
  [20, -24, 4],
];

export const xiddig = stoneSkin("xiddig", (dark) => (
  <>
    <RoundBody
      colors={
        dark
          ? ["#5A60C8", "#2A2E86", "#12143F"]
          : ["#FFFDF2", "#EFE6C8", "#BFB28A"]
      }
      rim={dark ? "#E9D08A" : "#8F845E"}
    />
    {dark ? (
      <>
        <Path path={star} color="#F3E0A6" />
        <Path
          path={star}
          color="#F3E0A6"
          style="stroke"
          strokeWidth={2}
          strokeJoin="round"
        />
        <Circle
          cx={0}
          cy={0}
          r={30}
          color="#F3E0A6"
          style="stroke"
          strokeWidth={4.5}
          opacity={0.95}
        />
      </>
    ) : (
      <>
        {craters.map(([x, y, r]) => (
          <Group key={x}>
            <Circle cx={x} cy={y} r={r} color="#C9BC90" opacity={0.6} />
            <Circle
              cx={x}
              cy={y}
              r={r}
              color="#A89A6C"
              style="stroke"
              strokeWidth={1}
              opacity={0.45}
            />
          </Group>
        ))}
        <Circle cx={0} cy={0} r={9} color="#5E5536" opacity={0.85} />
      </>
    )}
  </>
));
