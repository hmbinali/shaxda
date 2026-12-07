import type { GameState, PlayerId, PointId } from "@shaxda/game-engine";
import { useRef } from "react";
import {
  View,
  StyleSheet,
  useWindowDimensions,
  type GestureResponderEvent,
} from "react-native";
import { nearestPoint, systemEdge } from "./geometry";

import type { StoneSkin } from "./skins";

export interface BoardInputProps {
  state: GameState;
  size: number;
  perspective: PlayerId;
  selected: PointId | null;
  movable: ReadonlySet<PointId>;
  muted: boolean;
  reducedMotion: boolean;
  onPress?: (point: PointId) => void;
  onCancel?: () => void;
  onPreview: (point: PointId | null) => void;
  onInvalidDrop: () => void;
  onDrop: (from: PointId, to: PointId) => void;
  onLift: (point: PointId | null) => void;
  /** The equipped stone set, for the stone under the finger. */
  Stone?: StoneSkin["Stone"];
}

export function BoardInput(props: BoardInputProps) {
  const {
    state,
    size,
    perspective,
    selected,
    movable,
    onPress,
    onCancel,
    onPreview,
  } = props;
  const { width } = useWindowDimensions();
  const canStart = ({ nativeEvent }: GestureResponderEvent) =>
    nativeEvent.touches.length === 1 && !systemEdge(nativeEvent.pageX, width);
  const touch = useRef<{ x: number; y: number; point: PointId | null } | null>(
    null,
  );
  const near = (x: number, y: number) => nearestPoint(x, y, size, perspective);

  function cancelTap() {
    touch.current = null;
    onPreview(null);
  }

  function tapMoved(event: GestureResponderEvent) {
    const start = touch.current;
    const { locationX, locationY, touches } = event.nativeEvent;
    if (
      start &&
      (touches.length > 1 ||
        Math.hypot(locationX - start.x, locationY - start.y) > 8)
    )
      cancelTap();
  }

  const surface = (
    <View
      testID="board-touch-surface"
      style={StyleSheet.absoluteFill}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      onStartShouldSetResponder={canStart}
      onResponderGrant={(event) => {
        const { locationX: x, locationY: y } = event.nativeEvent;
        if (!canStart(event)) return;
        const point = near(x, y);
        touch.current = { x, y, point };
        if (state.phase !== "movement") onPreview(point);
      }}
      onResponderStart={tapMoved}
      onResponderMove={tapMoved}
      onResponderRelease={(event) => {
        tapMoved(event);
        const start = touch.current;
        cancelTap();
        if (!start) return;
        const end = near(
          event.nativeEvent.locationX,
          event.nativeEvent.locationY,
        );
        if (start.point !== end) return;
        if (end) onPress?.(end);
        else if (selected !== null) onCancel?.();
      }}
      onResponderTerminationRequest={() => true}
      onResponderTerminate={cancelTap}
    />
  );

  if (movable.size === 0) return surface;
  // Initialize the native worklet runtime only for positions with draggable stones.
  const { MovementInput } =
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- Placement and read-only boards do not initialize the drag runtime.
    require("./MovementInput") as typeof import("./MovementInput");
  return (
    <MovementInput {...props} cancelTap={cancelTap}>
      {surface}
    </MovementInput>
  );
}
