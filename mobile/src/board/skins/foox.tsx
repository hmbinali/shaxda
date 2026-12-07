import { Circle, Group, Path } from "@shopify/react-native-skia";
import { ART_RADIUS, FaceGradient, stoneSkin } from "./stoneArtwork";

const myrrh = `M46.9 -.3 C46.7 10.1 31 22.1 22.4 28.7 C13.8 35.3 6.5 40.2 -4.5 39.2
  C-15.5 38.2 -37.5 32.4 -43.5 22.5 C-49.5 12.5 -46.1 -9.5 -40.4 -20.5
  C-34.8 -31.5 -20.5 -41 -9.8 -43.2 C.9 -45.4 14.5 -40.9 23.9 -33.7
  C33.4 -26.6 47.2 -10.7 46.9 -.3Z`;
const resin = `M37.1 -4.1 C37.6 6.8 37.5 27.6 30.5 34.1 C23.5 40.6 7 36.7 -5.1 34.7
  C-17.3 32.8 -35.8 31 -42.4 22.5 C-49.1 14 -51.1 -6.7 -45.2 -16.2
  C-39.3 -25.8 -19 -32.3 -7 -34.9 C5.1 -37.4 19.9 -36.7 27.2 -31.6
  C34.6 -26.4 36.5 -15 37.1 -4.1Z`;
const myrrhFacet = `M5.1 -16.9 C5.3 -12.6 .3 -2.7 -3.5 -.7 C-7.3 1.4 -14.2 -2.2 -17.9 -4.5
  C-21.5 -6.9 -25.5 -11.2 -25.4 -14.9 C-25.4 -18.6 -21.1 -24.7 -17.7 -26.7
  C-14.4 -28.7 -9 -28.5 -5.2 -26.9 C-1.4 -25.2 4.8 -21.3 5.1 -16.9Z`;
const resinFacet = `M1.3 -17.3 C1.2 -12.4 1.8 -3.7 -1.9 -1.2 C-5.5 1.4 -16.4 .4 -20.7 -1.9
  C-25 -4.1 -28 -10 -27.6 -14.6 C-27.3 -19.2 -23.2 -26.9 -18.8 -29.4
  C-14.3 -32 -4.4 -32.2 -1 -30.1 C2.3 -28.1 1.5 -22.1 1.3 -17.3Z`;

export const foox = stoneSkin("foox", (dark) => {
  const path = dark ? myrrh : resin;
  // Fit each nugget's furthest tip to the same radius as a round stone.
  return (
    <Group transform={[{ scale: ART_RADIUS / (dark ? 49.02 : 48.76) }]}>
      <Path path={path} opacity={0.95}>
        <FaceGradient
          colors={
            dark
              ? ["#A0553A", "#5E2A1B", "#2C100A"]
              : ["#FFF0B5", "#EDB13F", "#A9690F"]
          }
          bounds={
            dark ? [-46.66, -43.76, 93.56, 83.09] : [-48.69, -36.3, 85.97, 74]
          }
        />
      </Path>
      <Path
        path={path}
        style="stroke"
        strokeWidth={1.5}
        strokeJoin="round"
        color={dark ? "#2C100A" : "#A9690F"}
      />
      <Path
        path={dark ? myrrhFacet : resinFacet}
        color={dark ? "#D99878" : "#FFF8D8"}
        opacity={0.38}
      />
      {dark ? (
        <Circle
          cx={0}
          cy={0}
          r={23}
          style="stroke"
          strokeWidth={5}
          color="#F3D9CC"
          opacity={0.8}
        />
      ) : (
        <Circle cx={0} cy={0} r={8.5} color="#5A3305" opacity={0.8} />
      )}
    </Group>
  );
});
