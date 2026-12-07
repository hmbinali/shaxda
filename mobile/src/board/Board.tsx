import {
  BOARD_VIEWBOX_SIZE,
  LEGAL_HINT_RADIUS,
  PIECE_RADIUS,
  SOCKET_RADIUS,
  buildBoardView,
} from "@shaxda/board";
import type { GameAction, PlayerId, PointId } from "@shaxda/game-engine";
import {
  Canvas,
  Circle,
  Line,
  RoundedRect,
  RadialGradient,
  vec,
} from "@shopify/react-native-skia";
import { useMemo, useState } from "react";
import {
  Animated,
  type LayoutChangeEvent,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import { haptic } from "../feel";
import { palette } from "../theme/colors";
import { Socket, Stone } from "./Stone";
import type { BoardProps } from "./types";

import { StoneSprite } from "./StoneSprite";
import { useActionMotion, type ReleasedMove } from "./useActionMotion";
import { useInvalidShake } from "./useInvalidShake";
import { JareGlow, JareLine } from "./JareLine";
import { BoardInput } from "./BoardInput";
import { hitRadius, pointCenter } from "./geometry";
import { useBoardFeedback } from "./useBoardFeedback";
import { useReducedMotion } from "../feel/useReducedMotion";
import { pointHint, jareDescription } from "./accessibility";
import { messages } from "@shaxda/i18n";

const useBoardRenderProbe = __DEV__
  ? // eslint-disable-next-line @typescript-eslint/no-require-imports -- Remove the entire probe from release bundles.
    (require("../feel/devBoardProbe") as typeof import("../feel/devBoardProbe"))
      .useBoardRenderProbe
  : () => {};

export function Board(props: BoardProps) {
  const { state, size: fixedSize } = props;
  const [measured, setMeasured] = useState(0);
  const size = fixedSize ?? measured;
  useBoardRenderProbe(size);
  const [invalidDrops, setInvalidDrops] = useState(0);
  const invalidNonce = (props.invalidNonce ?? 0) + invalidDrops;
  useBoardFeedback({ ...props, invalidNonce });
  const reducedMotion = useReducedMotion();
  const { offset, warningOpacity } = useInvalidShake(
    invalidNonce,
    reducedMotion,
  );
  // A new position, orientation or seat must cancel any in-flight touch.
  const position = Object.values(state.board)
    .map((p) => p ?? "-")
    .join("");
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
      accessible={false}
      accessibilityLabel={props.accessibilityLabel}
    >
      {size > 0 && (
        <Animated.View
          style={{
            width: size,
            height: size,
            transform: [{ translateX: offset }],
          }}
        >
          <BoardFace
            inputKey={`${position}:${state.phase}:${state.currentPlayer}:${props.perspective}:${size}:${props.interactive}`}
            {...props}
            onInvalidDrop={() => setInvalidDrops((count) => count + 1)}
            size={size}
            reducedMotion={reducedMotion}
          />
          {reducedMotion && (
            <Animated.View
              testID="board-invalid-outline"
              pointerEvents="none"
              aria-hidden
              style={[
                StyleSheet.absoluteFill,
                {
                  opacity: warningOpacity,
                  borderWidth: 3,
                  borderRadius: size * 0.054,
                  borderColor: palette.clay,
                },
              ]}
            />
          )}
        </Animated.View>
      )}
    </View>
  );
}

function BoardFace({
  state,
  selected,
  interactive,
  perspective = "A",
  onPointPress,
  onCancelSelection,
  lastAction = null,
  replayCue,
  muted = false,
  jareContext,
  captureTrayCenters,
  size,
  reducedMotion,
  inputKey,
  onInvalidDrop,
}: BoardProps & {
  size: number;
  reducedMotion: boolean;
  inputKey: string;
  onInvalidDrop: () => void;
}) {
  const [contact, setContact] = useState<{
    point: PointId;
    kind: "press" | "lift";
    key: string;
  } | null>(null);
  if (contact && contact.key !== inputKey) setContact(null);
  const [released, setReleased] = useState<ReleasedMove | null>(null);
  const flight = useActionMotion(
    { state, lastAction, size, perspective, captureTrayCenters },
    reducedMotion,
    released,
  );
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

  const at = (id: PointId) => pointCenter(id, size, perspective);
  const hitSize = 2 * hitRadius(size);
  const jareLines =
    replayCue?.jareLines ??
    view.jareLines
      .filter((line) => line.isCompleted)
      .map((line) => line.points);
  const markedAction =
    replayCue?.action ?? (reducedMotion ? lastAction?.action : undefined);
  const litPoints = new Set(jareLines.flat());
  const jareLabel = jareDescription(jareContext);
  function press(id: PointId) {
    if (!muted && selected !== id && view.movablePoints.has(id))
      void haptic("select");
    onPointPress?.(id);
  }

  return (
    <>
      <Canvas style={{ width: size, height: size }} pointerEvents="none">
        <RoundedRect
          x={0}
          y={0}
          width={size}
          height={size}
          r={5.4 * scale}
          color={palette.walnut}
        />
        <RoundedRect
          x={3 * scale}
          y={3 * scale}
          width={size - 6 * scale}
          height={size - 6 * scale}
          r={3.6 * scale}
          color={palette.maple}
        >
          <RadialGradient
            c={vec(size / 2, size * 0.45)}
            r={size * 0.76}
            colors={[palette.creamWarm, palette.maple, palette.umber]}
            positions={[0, 0.58, 1]}
          />
        </RoundedRect>
        {view.lines.map((line) => {
          const p1 = at(line.a);
          const p2 = at(line.b);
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
        {jareLines.map((line) => (
          <JareLine
            key={line.join("-")}
            line={line}
            size={size}
            perspective={perspective}
            context={jareContext}
          />
        ))}
        {view.points.map((point) => {
          const c = at(point.id);
          const target = point.isCaptureTarget || point.isRemovalTarget;
          return (
            <PointMarks
              key={point.id}
              cx={c.x}
              cy={c.y}
              scale={scale}
              occupant={
                (contact?.kind === "lift" && contact.point === point.id) ||
                flight?.hidden === point.id
                  ? null
                  : point.occupant
              }
              pressed={contact?.kind === "press" && contact.point === point.id}
              inJare={litPoints.has(point.id)}
              isSelected={!replayCue && point.isSelected}
              isLegalHint={!replayCue && point.isLegalHint}
              isTarget={!replayCue && target}
              isMovable={
                !replayCue &&
                interactive &&
                selected === null &&
                view.movablePoints.has(point.id)
              }
            />
          );
        })}
        {markedAction && (
          <ActionMarks action={markedAction} at={at} scale={scale} />
        )}
      </Canvas>
      <JareGlow
        nonce={lastAction?.formedJare ? lastAction.nonce : undefined}
        reduced={reducedMotion}
        lines={jareLines}
        size={size}
        perspective={perspective}
      />
      {view.points.map((point) => {
        const c = at(point.id);
        return (
          <Pressable
            key={point.id}
            testID={`board-point-${point.id}`}
            accessibilityRole={interactive ? "button" : "text"}
            accessibilityLabel={pointLabel(
              point.id,
              point.occupant,
              litPoints.has(point.id) ? jareLabel : undefined,
            )}
            accessibilityHint={
              interactive
                ? pointHint(point, view.movablePoints.has(point.id), state)
                : undefined
            }
            accessibilityState={{
              selected: point.isSelected,
              disabled: !interactive,
            }}
            disabled={!interactive}
            onPress={() => press(point.id)}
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
      {flight && (
        <StoneSprite
          {...flight.from}
          scale={scale}
          player={flight.player}
          style={{ transform: flight.transform }}
        />
      )}
      {interactive && (
        <BoardInput
          key={inputKey}
          state={state}
          size={size}
          perspective={perspective}
          selected={selected}
          movable={view.movablePoints}
          muted={muted}
          reducedMotion={reducedMotion}
          onPress={press}
          onCancel={onCancelSelection}
          onInvalidDrop={onInvalidDrop}
          onDrop={(from, to) => setReleased({ state, from, to })}
          onPreview={(point) =>
            setContact((current) =>
              point
                ? { point, kind: "press", key: inputKey }
                : current?.kind === "press"
                  ? null
                  : current,
            )
          }
          onLift={(point) =>
            setContact(point ? { point, kind: "lift", key: inputKey } : null)
          }
        />
      )}
    </>
  );
}

function ActionMarks({
  action,
  at,
  scale,
}: {
  action: GameAction;
  at: (id: PointId) => { x: number; y: number };
  scale: number;
}) {
  function ring(id: PointId, radius: number, color: string) {
    const { x, y } = at(id);
    return (
      <Circle
        cx={x}
        cy={y}
        r={radius * scale}
        style="stroke"
        strokeWidth={0.85 * scale}
        color={color}
      />
    );
  }

  // Leave room for the honey jare ring inside a marked stone.
  const stone = PIECE_RADIUS + 2;
  const socket = SOCKET_RADIUS + 1;
  switch (action.type) {
    case "place":
      return ring(action.point, stone, palette.selected);
    case "move":
      return (
        <>
          {ring(action.from, socket, palette.selected)}
          {ring(action.to, stone, palette.selected)}
        </>
      );
    case "removeInitial":
    case "capture":
      return ring(action.point, socket, palette.clay);
    case "resign":
      return null;
  }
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
  pressed: boolean;
  inJare: boolean;
}) {
  const { cx, cy, scale, occupant } = props;
  const pieceR = PIECE_RADIUS * scale;
  return (
    <>
      <Socket cx={cx} cy={cy} scale={scale} />
      {occupant !== null && (
        <Stone cx={cx} cy={cy} scale={scale} player={occupant} />
      )}
      {props.inJare && (
        <Circle
          cx={cx}
          cy={cy}
          r={pieceR + 0.9 * scale}
          color={palette.honey}
          style="stroke"
          strokeWidth={0.85 * scale}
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
      {(props.isSelected || props.pressed) && (
        <Circle
          cx={cx}
          cy={cy}
          r={pieceR + 1.1 * scale}
          color={palette.selected}
          style="stroke"
          strokeWidth={0.9 * scale}
        />
      )}
    </>
  );
}

// TODO(translation-review): Review the spoken order of the shared Somali labels.
function pointLabel(
  point: PointId,
  occupant: PlayerId | null,
  jareLabel?: string,
): string {
  const copy = messages.so.boardGallery;
  return [
    point,
    occupant ? copy.playerPiece[occupant] : copy.emptyPoint,
    jareLabel,
  ]
    .filter(Boolean)
    .join(", ");
}

const styles = StyleSheet.create({
  fill: { width: "100%", aspectRatio: 1 },
});
