import { PIECE_RADIUS } from "@shaxda/board";
import { replayActions, type PointId } from "@shaxda/game-engine";
import type { Equipped, StoneId } from "@shaxda/shared/progression-view";
import { Canvas } from "@shopify/react-native-skia";
import { memo } from "react";
import { View } from "react-native";
import { Board } from "@/board";
import { stoneSkins } from "@/board/skins";

// The six dark and six light stones in the Collection artboard.
const points: PointId[] = [
  "O1",
  "O2",
  "I4",
  "M2",
  "M7",
  "I2",
  "O6",
  "M5",
  "O3",
  "O8",
  "I8",
  "I6",
];
const position = replayActions(
  "A",
  points.map((point, i) => ({
    type: "place",
    player: i % 2 === 0 ? "A" : "B",
    point,
  })),
);
if (!position.ok) throw new Error("Invalid collection preview");
const demo = position.state;

export const BoardPreview = memo(function BoardPreview({
  board,
  stones,
  size,
}: Equipped & { size: number }) {
  return (
    <View aria-hidden pointerEvents="none">
      <Board
        state={demo}
        selected={null}
        interactive={false}
        muted
        size={size}
        skin={{ board, stones }}
      />
    </View>
  );
});

export const StonePreview = memo(function StonePreview({
  id,
  size,
}: {
  id: StoneId;
  size: number;
}) {
  const { Stone } = stoneSkins[id];
  // The artboard's 54-by-28 swatch, centred in the 62-by-44 white tile.
  const unit = (size * (54 / 62)) / 240;
  const height = (size * 44) / 62;
  const x = (size - 240 * unit) / 2;
  const cy = height / 2 - 4 * unit;
  const scale = (46 * unit) / PIECE_RADIUS;
  return (
    <Canvas aria-hidden pointerEvents="none" style={{ width: size, height }}>
      <Stone cx={x + 66 * unit} cy={cy} scale={scale} player="B" />
      <Stone cx={x + 174 * unit} cy={cy} scale={scale} player="A" />
    </Canvas>
  );
});
