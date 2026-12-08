import {
  BOARD_VIEWBOX_SIZE,
  LEGAL_HINT_RADIUS,
  PIECE_RADIUS,
  SOCKET_RADIUS,
  buildBoardView,
} from "@shaxda/board";
import type { GameAction, PlayerId, PointId } from "@shaxda/game-engine";
import { Canvas, Circle, Group } from "@shopify/react-native-skia";
import { useEffect, useMemo, useState } from "react";
import {
  Animated,
  type LayoutChangeEvent,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import { haptic } from "../feel";
import { palette } from "../theme/colors";
import { resolveSkins, type BoardSkin, type StoneSkin } from "./skins";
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

// EXPO_PUBLIC_FEEL_PROBES=1 keeps the probes in a release build for profiling.
// Unset, it inlines as undefined and Metro drops the require.
type RenderProbe = typeof import("../feel/devBoardProbe");
const useBoardRenderProbe =
  __DEV__ || process.env.EXPO_PUBLIC_FEEL_PROBES === "1"
    ? // eslint-disable-next-line @typescript-eslint/no-require-imports -- Remove the entire probe from release bundles.
      (require("../feel/devBoardProbe") as RenderProbe).useBoardRenderProbe
    : () => {};
type ActionProbe = typeof import("../feel/devActionProbe");
const useActionFrameProbe =
  __DEV__ || process.env.EXPO_PUBLIC_FEEL_PROBES === "1"
    ? // eslint-disable-next-line @typescript-eslint/no-require-imports -- Remove the entire probe from release bundles.
      (require("../feel/devActionProbe") as ActionProbe).useActionFrameProbe
    : () => {};

export function Board(props: BoardProps) {
  const { state, size: fixedSize } = props;
  const [measured, setMeasured] = useState(0);
  const size = fixedSize ?? measured;
  useBoardRenderProbe(size);
  useActionFrameProbe(props.lastAction);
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
  skin,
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
  const skins = resolveSkins(skin);
  // A new pair cross-fades from the old one (G1 §2 item 7), unless the player
  // asked for reduced motion; then it swaps at once.
  const [shown, setShown] = useState(skins);
  const [fading, setFading] = useState<typeof skins | null>(null);
  if (shown.board !== skins.board || shown.stones !== skins.stones) {
    setShown(skins);
    setFading(reducedMotion ? null : shown);
  }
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
  // The last move stays marked until the next one, so a reply is never
  // missed. A replay marks the frame it shows.
  const markedAction = replayCue?.action ?? lastAction?.action;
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
        <Group transform={[{ scale }]}>
          <skins.board.Surface />
        </Group>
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
              Stone={skins.stones.Stone}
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
          <ActionMarks
            action={markedAction}
            at={at}
            scale={scale}
            live={!replayCue}
          />
        )}
      </Canvas>
      {fading && (
        <SkinFade
          key={`${fading.board.id}:${fading.stones.id}`}
          board={fading.board}
          stones={fading.stones}
          size={size}
          occupied={view.points.flatMap((point) =>
            point.occupant ? [{ ...at(point.id), player: point.occupant }] : [],
          )}
          onDone={setFading}
        />
      )}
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
          Stone={skins.stones.Stone}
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
          Stone={skins.stones.Stone}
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
  live,
}: {
  action: GameAction;
  at: (id: PointId) => { x: number; y: number };
  scale: number;
  /** A live game marks its last move in a colour no other ring uses. */
  live: boolean;
}) {
  function ring(id: PointId, radius: number, color: string) {
    const { x, y } = at(id);
    return (
      <Ring
        cx={x}
        cy={y}
        r={radius * scale}
        width={0.85 * scale}
        scale={scale}
        color={color}
      />
    );
  }

  // Leave room for the honey jare ring inside a marked stone.
  const stone = PIECE_RADIUS + 2;
  const socket = SOCKET_RADIUS + 1;
  // Blue means "selected" in a live game, so the last move is drawn in paper.
  const moved = live ? palette.paper : palette.selected;
  switch (action.type) {
    case "place":
      return ring(action.point, stone, moved);
    case "move":
      return (
        <>
          {ring(action.from, socket, moved)}
          {ring(action.to, stone, moved)}
        </>
      );
    case "removeInitial":
    case "capture":
      return ring(action.point, socket, palette.clay);
    case "resign":
      return null;
  }
}

/** The previous skin drawn over the new one while it fades out. */
function SkinFade({
  board,
  stones,
  size,
  occupied,
  onDone,
}: {
  board: BoardSkin;
  stones: StoneSkin;
  size: number;
  occupied: { x: number; y: number; player: PlayerId }[];
  /** Receives null when the fade ends; a state setter keeps it stable. */
  onDone: (next: null) => void;
}) {
  const [opacity] = useState(() => new Animated.Value(1));
  useEffect(() => {
    const fade = Animated.timing(opacity, {
      toValue: 0,
      duration: 180,
      useNativeDriver: true,
    });
    fade.start(({ finished }) => finished && onDone(null));
    return () => fade.stop();
  }, [opacity, onDone]);
  const scale = size / BOARD_VIEWBOX_SIZE;
  return (
    <Animated.View
      testID="board-skin-fade"
      pointerEvents="none"
      aria-hidden
      style={[StyleSheet.absoluteFill, { opacity }]}
    >
      <Canvas style={{ width: size, height: size }}>
        <Group transform={[{ scale }]}>
          <board.Surface />
        </Group>
        {occupied.map(({ x, y, player }) => (
          <stones.Stone
            key={`${x}:${y}`}
            cx={x}
            cy={y}
            scale={scale}
            player={player}
          />
        ))}
      </Canvas>
    </Animated.View>
  );
}

function PointMarks(props: {
  cx: number;
  cy: number;
  scale: number;
  Stone: StoneSkin["Stone"];
  occupant: PlayerId | null;
  isSelected: boolean;
  isLegalHint: boolean;
  isTarget: boolean;
  isMovable: boolean;
  pressed: boolean;
  inJare: boolean;
}) {
  const { cx, cy, scale, occupant, Stone } = props;
  const pieceR = PIECE_RADIUS * scale;
  return (
    <>
      {occupant !== null && (
        <Stone cx={cx} cy={cy} scale={scale} player={occupant} />
      )}
      {props.inJare && (
        <Ring
          cx={cx}
          cy={cy}
          r={pieceR + 0.9 * scale}
          width={0.85 * scale}
          scale={scale}
          color={palette.honey}
        />
      )}
      {props.isMovable && !props.isSelected && (
        <Ring
          cx={cx}
          cy={cy}
          r={pieceR + 0.9 * scale}
          width={0.5 * scale}
          scale={scale}
          color={palette.legal}
        />
      )}
      {props.isTarget && (
        <Ring
          cx={cx}
          cy={cy}
          r={pieceR + 1.1 * scale}
          width={0.9 * scale}
          scale={scale}
          color={palette.clay}
        />
      )}
      {props.isLegalHint && (
        <>
          <Circle
            cx={cx}
            cy={cy}
            r={(LEGAL_HINT_RADIUS + RING_EDGE_WIDTH) * scale}
            color={RING_EDGE}
          />
          <Circle
            cx={cx}
            cy={cy}
            r={LEGAL_HINT_RADIUS * scale}
            color={palette.legal}
          />
        </>
      )}
      {(props.isSelected || props.pressed) && (
        <Ring
          cx={cx}
          cy={cy}
          r={pieceR + 1.1 * scale}
          width={0.9 * scale}
          scale={scale}
          color={palette.selected}
        />
      )}
    </>
  );
}

/**
 * A coloured ring over a dark edge. On the light wood the colours alone are
 * between 1.2 and 2.9 to 1; the edge carries the ring where the colour
 * cannot.
 */
function Ring({
  cx,
  cy,
  r,
  width,
  scale,
  color,
}: {
  cx: number;
  cy: number;
  r: number;
  width: number;
  scale: number;
  color: string;
}) {
  return (
    <>
      <Circle
        cx={cx}
        cy={cy}
        r={r}
        style="stroke"
        strokeWidth={width + 2 * RING_EDGE_WIDTH * scale}
        color={RING_EDGE}
      />
      <Circle
        cx={cx}
        cy={cy}
        r={r}
        style="stroke"
        strokeWidth={width}
        color={color}
      />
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

// A dark edge under a coloured ring keeps it readable on light wood.
const RING_EDGE = "rgba(42, 26, 18, 0.6)";
/** How far the edge shows on each side of the colour, in board units. */
const RING_EDGE_WIDTH = 0.35;

const styles = StyleSheet.create({
  fill: { width: "100%", aspectRatio: 1 },
});
