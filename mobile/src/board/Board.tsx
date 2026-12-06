import {
  BOARD_VIEWBOX_SIZE,
  HIT_RADIUS,
  LEGAL_HINT_RADIUS,
  PIECE_RADIUS,
  SOCKET_RADIUS,
  buildBoardView,
} from "@shaxda/board";
import type { PlayerId, PointId } from "@shaxda/game-engine";
import {
  Canvas,
  Circle,
  Line,
  RoundedRect,
  vec,
} from "@shopify/react-native-skia";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  type LayoutChangeEvent,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import { haptic, playSound } from "../feel";
import { palette } from "../theme/colors";
import type { BoardProps } from "./types";

// M0 board: tap only, flat Asal colours. L1 owns drawing, motion and skins
// behind the same props (docs/mobile/board-api.md).
const MIN_HIT_SIZE = 44;

const pieceFill: Record<PlayerId, string> = {
  A: palette.walnut,
  B: palette.paper,
};

export function Board({
  state,
  selected,
  interactive,
  perspective = "A",
  onPointPress,
  onCancelSelection,
  lastAction = null,
  invalidNonce = 0,
  muted = false,
  size: fixedSize,
  accessibilityLabel,
}: BoardProps) {
  const [measured, setMeasured] = useState(0);
  const size = fixedSize ?? measured;
  const scale = size / BOARD_VIEWBOX_SIZE;

  const view = useMemo(
    () =>
      buildBoardView(state, {
        selected,
        lastAction:
          lastAction === null
            ? null
            : { action: lastAction.action, formedJare: lastAction.formedJare },
      }),
    [state, selected, lastAction],
  );

  // Perspective "B" turns the board half a turn so seat B sits at the bottom.
  const at = (x: number, y: number) =>
    perspective === "A"
      ? { x: x * scale, y: y * scale }
      : {
          x: (BOARD_VIEWBOX_SIZE - x) * scale,
          y: (BOARD_VIEWBOX_SIZE - y) * scale,
        };
  const pointAt = new Map(view.points.map((point) => [point.id, point]));

  useFeel(lastAction, invalidNonce, muted);

  const hitSize = Math.max(MIN_HIT_SIZE, HIT_RADIUS * 2 * scale);

  return (
    <View
      style={
        fixedSize === undefined ? styles.fill : { width: size, height: size }
      }
      onLayout={
        fixedSize === undefined
          ? (event: LayoutChangeEvent) =>
              setMeasured(event.nativeEvent.layout.width)
          : undefined
      }
      accessibilityLabel={accessibilityLabel}
    >
      {size > 0 && (
        <>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={selected !== null ? onCancelSelection : undefined}
            accessible={false}
          />
          <Canvas style={{ width: size, height: size }} pointerEvents="none">
            <RoundedRect
              x={0}
              y={0}
              width={size}
              height={size}
              r={16}
              color={palette.maple}
            />
            {view.lines.map((line) => {
              const a = pointAt.get(line.a)!;
              const b = pointAt.get(line.b)!;
              const p1 = at(a.x, a.y);
              const p2 = at(b.x, b.y);
              return (
                <Line
                  key={`${line.a}-${line.b}`}
                  p1={vec(p1.x, p1.y)}
                  p2={vec(p2.x, p2.y)}
                  color={palette.walnut}
                  strokeWidth={Math.max(1, 0.7 * scale)}
                />
              );
            })}
            {view.jareLines
              .filter((line) => line.isCompleted)
              .map((line) => {
                const first = pointAt.get(line.points[0])!;
                const last = pointAt.get(line.points[2])!;
                const p1 = at(first.x, first.y);
                const p2 = at(last.x, last.y);
                return (
                  <Line
                    key={line.id}
                    p1={vec(p1.x, p1.y)}
                    p2={vec(p2.x, p2.y)}
                    color={palette.honey}
                    strokeWidth={1.6 * scale}
                    strokeCap="round"
                  />
                );
              })}
            {view.points.map((point) => {
              const c = at(point.x, point.y);
              const target = point.isCaptureTarget || point.isRemovalTarget;
              return (
                <PointMarks
                  key={point.id}
                  cx={c.x}
                  cy={c.y}
                  scale={scale}
                  occupant={point.occupant}
                  isSelected={point.isSelected}
                  isLegalHint={point.isLegalHint}
                  isTarget={target}
                  isMovable={
                    interactive &&
                    selected === null &&
                    view.movablePoints.has(point.id)
                  }
                />
              );
            })}
          </Canvas>
          {view.points.map((point) => {
            const c = at(point.x, point.y);
            return (
              <Pressable
                key={point.id}
                testID={`board-point-${point.id}`}
                accessibilityRole="button"
                accessibilityLabel={pointLabel(point.id, point.occupant)}
                accessibilityState={{
                  selected: point.isSelected,
                  disabled: !interactive,
                }}
                disabled={!interactive}
                onPress={() => onPointPress?.(point.id)}
                style={{
                  position: "absolute",
                  left: c.x - hitSize / 2,
                  top: c.y - hitSize / 2,
                  width: hitSize,
                  height: hitSize,
                }}
              />
            );
          })}
        </>
      )}
    </View>
  );
}

function PointMarks(props: {
  cx: number;
  cy: number;
  scale: number;
  occupant: PlayerId | null;
  isSelected: boolean;
  isLegalHint: boolean;
  isTarget: boolean;
  isMovable: boolean;
}) {
  const { cx, cy, scale, occupant } = props;
  const pieceR = PIECE_RADIUS * scale;
  return (
    <>
      <Circle
        cx={cx}
        cy={cy}
        r={SOCKET_RADIUS * scale}
        color={palette.walnut}
      />
      {occupant !== null && (
        <>
          <Circle cx={cx} cy={cy} r={pieceR} color={pieceFill[occupant]} />
          <Circle
            cx={cx}
            cy={cy}
            r={pieceR}
            color={palette.walnut}
            style="stroke"
            strokeWidth={Math.max(1, 0.4 * scale)}
          />
        </>
      )}
      {props.isSelected && (
        <Circle
          cx={cx}
          cy={cy}
          r={pieceR + 1.1 * scale}
          color={palette.selected}
          style="stroke"
          strokeWidth={0.9 * scale}
        />
      )}
      {props.isMovable && !props.isSelected && (
        <Circle
          cx={cx}
          cy={cy}
          r={pieceR + 0.9 * scale}
          color={palette.legal}
          style="stroke"
          strokeWidth={0.5 * scale}
        />
      )}
      {props.isTarget && (
        <Circle
          cx={cx}
          cy={cy}
          r={pieceR + 1.1 * scale}
          color={palette.clay}
          style="stroke"
          strokeWidth={0.9 * scale}
        />
      )}
      {props.isLegalHint && (
        <Circle
          cx={cx}
          cy={cy}
          r={LEGAL_HINT_RADIUS * scale}
          color={palette.legal}
        />
      )}
    </>
  );
}

// TODO(translation-review): M0 point labels; L1 moves them to @shaxda/i18n.
function pointLabel(point: PointId, occupant: PlayerId | null): string {
  return occupant === null
    ? `Bar ${point}, bannaan`
    : `Bar ${point}, dhagax ${occupant}`;
}

// A muted board still records each nonce, so unmuting never replays an old event.
function useFeel(
  lastAction: BoardProps["lastAction"],
  invalidNonce: number,
  muted: boolean,
) {
  const seenAction = useRef(lastAction?.nonce);
  const seenInvalid = useRef(invalidNonce);

  useEffect(() => {
    if (lastAction == null || lastAction.nonce === seenAction.current) return;
    seenAction.current = lastAction.nonce;
    const { type } = lastAction.action;
    if (muted || type === "resign") return;
    const event = lastAction.formedJare
      ? "jare"
      : type === "capture" || type === "removeInitial"
        ? "capture"
        : type;
    void haptic(event);
    playSound(event);
  }, [lastAction, muted]);

  useEffect(() => {
    if (invalidNonce === seenInvalid.current) return;
    seenInvalid.current = invalidNonce;
    if (muted) return;
    void haptic("invalid");
    playSound("invalid");
  }, [invalidNonce, muted]);
}

const styles = StyleSheet.create({
  fill: { width: "100%", aspectRatio: 1 },
});
