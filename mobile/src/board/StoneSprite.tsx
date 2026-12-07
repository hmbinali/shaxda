import { Canvas } from "@shopify/react-native-skia";
import type { PlayerId } from "@shaxda/game-engine";
import type { ComponentProps } from "react";
import { Animated, StyleSheet } from "react-native";
import { qori } from "./skins/qori";
import type { StoneSkin } from "./skins";

export function StoneSprite({
  x,
  y,
  scale,
  player,
  lifted = false,
  Stone = qori.Stone,
  style,
}: {
  x: number;
  y: number;
  scale: number;
  player: PlayerId;
  lifted?: boolean;
  Stone?: StoneSkin["Stone"];
  style?: ComponentProps<typeof Animated.View>["style"];
}) {
  const pad = 8 * scale;
  return (
    <Animated.View
      pointerEvents="none"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        {
          position: "absolute",
          left: x - pad,
          top: y - pad,
          width: 2 * pad,
          height: 2 * pad,
        },
        style,
      ]}
    >
      <Canvas style={StyleSheet.absoluteFill}>
        <Stone
          cx={pad}
          cy={pad}
          scale={scale}
          player={player}
          lifted={lifted}
        />
      </Canvas>
    </Animated.View>
  );
}
