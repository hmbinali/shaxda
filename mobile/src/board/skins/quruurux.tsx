import { Circle, Group, Path } from "@shopify/react-native-skia";
import { ART_RADIUS, FaceGradient, Glint, stoneSkin } from "./stoneArtwork";

const basalt = `M44.9 -.4 C46.5 8.7 45.4 19.5 40.2 26.5
  C34.9 33.4 24.1 40.4 13.3 41.4 C2.5 42.4 -15.1 37 -24.7 32.6
  C-34.3 28.1 -41.2 21.7 -44.3 14.6 C-47.5 7.5 -47.6 -1.2 -43.7 -10
  C-39.8 -18.8 -29.8 -33.2 -20.8 -38.1 C-11.9 -43 1.1 -41.2 9.8 -39.5
  C18.4 -37.8 25.1 -34.3 31 -27.7 C36.8 -21.2 43.4 -9.4 44.9 -.4Z`;
const quartz = `M42.6 -2.5 C41.7 6.1 38.8 18.1 33.7 25.3
  C28.7 32.5 22.8 38.9 12.4 40.8 C2.1 42.8 -19.3 41.9 -28.3 37
  C-37.4 32.1 -39.8 20.2 -41.9 11.6 C-44.1 3 -44.3 -7.1 -41.4 -14.5
  C-38.4 -22 -32 -27.8 -24.2 -33.1 C-16.4 -38.4 -5.4 -47.4 5.2 -46.3
  C15.9 -45.2 33.3 -33.8 39.5 -26.5 C45.8 -19.2 43.6 -11.2 42.6 -2.5Z`;

const basaltFlecks = [
  [3, 29, 1.5],
  [1, 29, 1.5],
  [28, 27, 2.6],
  [-17, 29, 2],
  [25, -30, 2],
  [29, 28, 2.6],
  [18, -31, 2.6],
];
const quartzFlecks = [
  [13, -33, 1.5],
  [30, -28, 2.6],
  [15, 27, 2.6],
  [25, 26, 2.6],
  [29, -27, 2],
  [14, 30, 2],
  [27, 27, 2.6],
];

export const quruurux = stoneSkin("quruurux", (dark) => {
  const path = dark ? basalt : quartz;
  // Farthest point of each irregular outline from the artboard's stone center.
  return (
    <Group transform={[{ scale: ART_RADIUS / (dark ? 48.21 : 47.8) }]}>
      <Path path={path}>
        <FaceGradient
          colors={
            dark
              ? ["#7A7E84", "#3A3D42", "#17181B"]
              : ["#FFFFFF", "#ECEAE6", "#B9B4AB"]
          }
          bounds={
            dark
              ? [-46.67, -41.28, 92.25, 82.8]
              : [-43.56, -46.39, 87.36, 88.18]
          }
        />
      </Path>
      <Path
        path={path}
        color={dark ? "#17181B" : "#8F8676"}
        style="stroke"
        strokeWidth={1.5}
      />
      {(dark ? basaltFlecks : quartzFlecks).map(([x, y, r]) => (
        <Circle
          key={x}
          cx={x}
          cy={y}
          r={r}
          color={dark ? "#FFFFFF" : "#8F8676"}
          opacity={dark ? 0.22 : 0.5}
        />
      ))}
      <Glint opacity={0.35} />
      {dark ? (
        <Circle
          cx={0}
          cy={0}
          r={26}
          style="stroke"
          strokeWidth={5.5}
          color="#ECEAE6"
          opacity={0.85}
        />
      ) : (
        <Circle cx={0} cy={0} r={8.5} color="#3A3D42" opacity={0.85} />
      )}
    </Group>
  );
});
