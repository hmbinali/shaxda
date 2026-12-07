import { PIECE_RADIUS } from "@shaxda/board";
import { Circle, RadialGradient, vec } from "@shopify/react-native-skia";
import { palette } from "../../theme/colors";
import type { StoneProps, StoneSkin } from "./types";

// Qori (Kit-A), the stones the app has always drawn: seat A dark with a cream
// ring, seat B maple with a walnut dot.

function QoriStone({ cx, cy, scale, player, lifted = false }: StoneProps) {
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

export const qori: StoneSkin = { id: "qori", Stone: QoriStone };
