import { PIECE_RADIUS } from "@shaxda/board";
import type { StoneId } from "@shaxda/shared/progression-view";
import {
  Circle,
  Group,
  Oval,
  RadialGradient,
  vec,
} from "@shopify/react-native-skia";
import type { ReactElement } from "react";
import { palette } from "../../theme/colors";
import type { StoneProps, StoneSkin } from "./types";

// Stone-Ideas draws each face at radius 46. Each set expresses its vectors
// relative to the face center, then this group places them in canvas pixels.
export const ART_RADIUS = 46;

export function stoneSkin(
  id: StoneId,
  drawFace: (dark: boolean) => ReactElement,
): StoneSkin {
  // The two faces are static, including their material details and seat marks.
  const faces = { A: drawFace(true), B: drawFace(false) };
  function Stone({ cx, cy, scale, player, lifted = false }: StoneProps) {
    const radius = PIECE_RADIUS * scale;
    const shadowX = cx + scale * 0.65;
    const shadowY = cy + scale * (lifted ? 2.3 : 0.9);
    const shadowRadius = radius * (lifted ? 1.12 : 1);
    return (
      <>
        <Circle
          cx={shadowX}
          cy={shadowY}
          r={shadowRadius}
          color={palette.theme}
          opacity={lifted ? 0.32 : 0.25}
        >
          {lifted && (
            <RadialGradient
              c={vec(shadowX, shadowY)}
              r={shadowRadius}
              colors={[palette.theme, palette.theme, palette.theme + "00"]}
              positions={[0, 0.6, 1]}
            />
          )}
        </Circle>
        <Group
          transform={[
            { translateX: cx },
            { translateY: cy },
            { scale: radius / ART_RADIUS },
          ]}
        >
          {faces[player]}
        </Group>
      </>
    );
  }
  return { id, Stone };
}

type GradientColors = [string, string, string];
type Bounds = [x: number, y: number, width: number, height: number];

// The SVG gradients share objectBoundingBox coordinates, including on
// non-circular bodies where the highlight stretches with the outline.
export function FaceGradient({
  colors,
  bounds = [-46, -46, 92, 92],
}: {
  colors: GradientColors;
  bounds?: Bounds;
}) {
  const [x, y, width, height] = bounds;
  return (
    <RadialGradient
      c={vec(0.36, 0.3)}
      r={0.82}
      colors={colors}
      positions={[0, 0.55, 1]}
      transform={[
        { translateX: x },
        { translateY: y },
        { scaleX: width },
        { scaleY: height },
      ]}
    />
  );
}

export function RoundBody({
  colors,
  rim,
  opacity = 1,
}: {
  colors: GradientColors;
  rim: string;
  opacity?: number;
}) {
  return (
    <>
      <Circle cx={0} cy={0} r={ART_RADIUS} opacity={opacity}>
        <FaceGradient colors={colors} />
      </Circle>
      <Circle
        cx={0}
        cy={0}
        r={ART_RADIUS}
        color={rim}
        style="stroke"
        strokeWidth={1.5}
      />
    </>
  );
}

// A slanted reflection, broader on pearl than on polished pebbles and coins.
export function Glint({
  opacity,
  pearl = false,
}: {
  opacity: number;
  pearl?: boolean;
}) {
  const [cx, cy, rx, ry] = pearl
    ? [-12, -16, 22, 15]
    : [-13.8, -19.3, 16.6, 9.2];
  return (
    <Oval
      x={cx - rx}
      y={cy - ry}
      width={2 * rx}
      height={2 * ry}
      origin={vec(cx, cy)}
      transform={[{ rotate: (-28 * Math.PI) / 180 }]}
      color="#FFFFFF"
      opacity={opacity}
    />
  );
}
