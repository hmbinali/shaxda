import { PIECE_RADIUS, SOCKET_RADIUS } from "@shaxda/board";
import type { PlayerId } from "@shaxda/game-engine";
import { Circle, RadialGradient, vec } from "@shopify/react-native-skia";
import { palette } from "../theme/colors";

type Position = { cx: number; cy: number; scale: number };

export function Socket({ cx, cy, scale }: Position) {
  return (
    <>
      <Circle cx={cx} cy={cy} r={SOCKET_RADIUS * scale} color={palette.maple} />
      <Circle
        cx={cx}
        cy={cy}
        r={SOCKET_RADIUS * scale}
        color={palette.walnut}
        opacity={0.3}
      />
      <Circle
        cx={cx}
        cy={cy}
        r={SOCKET_RADIUS * scale}
        color={palette.creamWarm}
        style="stroke"
        strokeWidth={0.45 * scale}
        opacity={0.75}
      />
    </>
  );
}

export function Stone({
  cx,
  cy,
  scale,
  player,
  lifted = false,
}: Position & { player: PlayerId; lifted?: boolean }) {
  const dark = player === "A";
  const radius = PIECE_RADIUS * scale;
  const rim = dark ? palette.cream : palette.walnut;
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
      <Circle
        cx={cx}
        cy={cy}
        r={radius}
        color={dark ? palette.ebony : palette.maple}
      >
        <RadialGradient
          c={vec(cx - radius * 0.32, cy - radius * 0.44)}
          r={radius * 1.5}
          colors={
            dark
              ? [palette.umber, palette.ebony, palette.ink]
              : [palette.paper, palette.maple, palette.umber]
          }
          positions={[0, 0.55, 1]}
        />
      </Circle>
      <Circle
        cx={cx}
        cy={cy}
        r={radius}
        color={rim}
        style="stroke"
        strokeWidth={0.46 * scale}
      />
      {dark ? (
        <Circle
          cx={cx}
          cy={cy}
          r={2.4 * scale}
          color={rim}
          style="stroke"
          strokeWidth={0.55 * scale}
        />
      ) : (
        <Circle cx={cx} cy={cy} r={0.85 * scale} color={palette.walnut} />
      )}
    </>
  );
}
