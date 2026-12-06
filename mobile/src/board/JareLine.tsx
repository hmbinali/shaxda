import { Canvas, Circle, Line, vec } from "@shopify/react-native-skia";
import type { BoardJareLineView } from "@shaxda/board";
import type { PlayerId } from "@shaxda/game-engine";
import { useEffect, useRef, useState } from "react";
import { Animated, StyleSheet } from "react-native";
import { palette } from "../theme/colors";
import { pointCenter } from "./geometry";
import type { BoardProps } from "./types";

export function JareLine({
  line,
  size,
  perspective,
  context,
}: {
  line: BoardJareLineView;
  size: number;
  perspective: PlayerId;
  context: BoardProps["jareContext"];
}) {
  const [a, middle, b] = line.points.map((id) =>
    pointCenter(id, size, perspective),
  );
  const scale = size / 100;
  const ends = {
    p1: vec(a.x, a.y),
    p2: vec(b.x, b.y),
    strokeCap: "round" as const,
  };
  return (
    <>
      <Line {...ends} color={palette.walnut} strokeWidth={3.1 * scale} />
      <Line {...ends} color={palette.honey} strokeWidth={2.1 * scale} />
      {context === "repeatedJare" && (
        <Line {...ends} color={palette.walnut} strokeWidth={0.65 * scale} />
      )}
      {context === "irmaan" &&
        [a, b].map((end, i) => {
          const cx = (end.x + middle.x) / 2;
          const cy = (end.y + middle.y) / 2;
          return (
            <Circle
              key={i}
              cx={cx}
              cy={cy}
              r={1.9 * scale}
              color={palette.walnut}
            />
          );
        })}
    </>
  );
}

export function JareGlow({
  nonce,
  reduced,
  lines,
  perspective,
  size,
}: {
  nonce?: number;
  reduced: boolean;
  lines: BoardJareLineView[];
  perspective: PlayerId;
  size: number;
}) {
  const [opacity] = useState(() => new Animated.Value(0));
  const seen = useRef(nonce);
  useEffect(() => {
    opacity.setValue(0);
    if (nonce === undefined || nonce === seen.current) return;
    seen.current = nonce;
    if (reduced) return;
    opacity.setValue(0.9);
    const glow = Animated.timing(opacity, {
      toValue: 0,
      duration: 360,
      useNativeDriver: true,
    });
    glow.start();
    return () => glow.stop();
  }, [nonce, opacity, reduced]);
  if (reduced || nonce === undefined || !lines.length) return null;
  const scale = size / 100;
  return (
    <Animated.View
      pointerEvents="none"
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, { opacity }]}
    >
      <Canvas style={StyleSheet.absoluteFill}>
        {lines.flatMap((line) =>
          line.points.map((id) => {
            const center = pointCenter(id, size, perspective);
            return (
              <Circle
                key={line.id + id}
                cx={center.x}
                cy={center.y}
                r={5.4 * scale}
                style="stroke"
                strokeWidth={1.3 * scale}
                color={palette.cream}
              />
            );
          }),
        )}
      </Canvas>
    </Animated.View>
  );
}
