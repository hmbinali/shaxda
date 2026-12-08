import type { PlayerId } from "@shaxda/game-engine";
import { useState, type ReactNode } from "react";
import { StyleSheet, View, type LayoutChangeEvent } from "react-native";
import { Board, type BoardProps } from "@/board";
import { colors, palette } from "@/theme/colors";

type Point = { x: number; y: number };
type Part = "top" | "bottom" | "board";

export function BoardWithTrays(
  props: Omit<BoardProps, "captureTrayCenters"> & {
    size: number;
    /** Drawn above the board, in the board's own coordinates. Must not take touches. */
    overlay?: ReactNode;
  },
) {
  const { overlay, ...boardProps } = props;
  const bottom = props.perspective ?? "A";
  const seats = { bottom, top: bottom === "A" ? "B" : "A" } as const;
  const [points, setPoints] = useState<Partial<Record<Part, Point>>>({});

  // All three measured views are siblings, outside the far rail's rotation.
  // Scrolling or centering the whole group doesn't change these offsets.
  function measure(part: Part, event: LayoutChangeEvent) {
    const { x, y, width, height } = event.nativeEvent.layout;
    const point =
      part === "board" ? { x, y } : { x: x + width / 2, y: y + height / 2 };
    setPoints((previous) =>
      previous[part]?.x === point.x && previous[part]?.y === point.y
        ? previous
        : { ...previous, [part]: point },
    );
  }

  const centers: Partial<Record<PlayerId, Point>> = {};
  for (const side of ["top", "bottom"] as const) {
    const center = points[side];
    if (points.board && center)
      centers[seats[side]] = {
        x: center.x - points.board.x,
        y: center.y - points.board.y,
      };
  }

  function tray(side: "top" | "bottom") {
    const owner = seats[side];
    const opponent = owner === "A" ? "B" : "A";
    const { players, initialRemoval } = props.state;
    const removed =
      players[opponent].captured + Number(initialRemoval.removedBy[opponent]);
    return (
      <View
        testID={`capture-tray-${owner}`}
        aria-hidden
        onLayout={(event) => measure(side, event)}
        // An empty tray keeps its place, for the capture animation, but
        // draws nothing: an empty outlined pill reads as a mystery control.
        style={[styles.tray, removed > 0 && styles.filled]}
      >
        {Array.from({ length: removed }, (_, index) => (
          <View
            key={index}
            style={[
              styles.stone,
              {
                backgroundColor:
                  owner === "A" ? colors.pieceDark : colors.pieceLight,
              },
            ]}
          />
        ))}
      </View>
    );
  }

  return (
    <View style={styles.group}>
      {tray("top")}
      <View
        testID="board-origin"
        onLayout={(event) => measure("board", event)}
        style={styles.board}
      >
        <Board {...boardProps} captureTrayCenters={centers} />
        {overlay}
      </View>
      {tray("bottom")}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { alignItems: "center", gap: 4 },
  board: { zIndex: 1 },
  // Wide enough for every stone a player can lose.
  tray: {
    width: 140,
    height: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "transparent",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  filled: { borderColor: palette.umber, backgroundColor: palette.cream },
  stone: {
    width: 9,
    height: 9,
    borderRadius: 5,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: palette.walnut,
  },
});
