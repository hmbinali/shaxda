import { BOARD_VIEWBOX_SIZE } from "@shaxda/board";
import {
  getActingPlayer,
  legalActions,
  type PointId,
} from "@shaxda/game-engine";
import { useLayoutEffect, useMemo, useRef, type ReactElement } from "react";
import { StyleSheet, useWindowDimensions } from "react-native";
import {
  GestureDetector,
  GestureHandlerRootView,
  GestureStateManager,
  usePanGesture,
} from "react-native-gesture-handler";
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { haptic } from "../feel";
import type { BoardInputProps } from "./BoardInput";
import { nearestPoint, pointCenter, systemEdge } from "./geometry";
import { StoneSprite } from "./StoneSprite";

// EXPO_PUBLIC_FEEL_PROBES=1 keeps the drag probe in a profiling release build.
const useBoardPan =
  __DEV__ || process.env.EXPO_PUBLIC_FEEL_PROBES === "1"
    ? // eslint-disable-next-line @typescript-eslint/no-require-imports -- Release uses the native pan hook directly.
      (require("../feel/devDragProbe") as typeof import("../feel/devDragProbe"))
        .useMeasuredPan
    : usePanGesture;

export function MovementInput({
  state,
  size,
  perspective,
  selected,
  muted,
  reducedMotion,
  onLift,
  onDrop,
  onPress,
  onInvalidDrop,
  cancelTap,
  children,
  Stone,
}: BoardInputProps & { cancelTap: () => void; children: ReactElement }) {
  const { width } = useWindowDimensions();
  const targets = useMemo(() => {
    const bySource: Partial<Record<PointId, PointId[]>> = {};
    for (const action of legalActions(state)) {
      if (action.type === "move")
        (bySource[action.from] ??= []).push(action.to);
    }
    return bySource;
  }, [state]);
  const board = state.board;
  const mounted = useRef(false);
  useLayoutEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // Keep a painted stone ready. Activation, tracking and settling can then
  // update pixels even while React processes the selection callback.
  const source = useSharedValue<PointId | null>(null);
  const interrupted = useSharedValue(false);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const lift = useSharedValue(0);
  const visible = useSharedValue(0);
  const scale = size / BOARD_VIEWBOX_SIZE;
  const pad = 8 * scale;
  const style = useAnimatedStyle(() => ({
    opacity: visible.get(),
    transform: [
      { translateX: x.get() - pad },
      { translateY: y.get() - pad - lift.get() * 10 },
      { scale: 1 + 0.08 * lift.get() },
    ],
  }));

  function begin(id: PointId) {
    if (!mounted.current) return;
    cancelTap();
    onLift(id);
    if (id !== selected) onPress?.(id);
    else if (!muted) void haptic("select");
  }

  function settle() {
    if (mounted.current) onLift(null);
  }

  function finish(from: PointId, to: PointId | null, warn: boolean) {
    if (!mounted.current) return;
    if (to) {
      onDrop(from, to);
      onPress?.(to);
    } else if (warn) {
      onInvalidDrop();
    }
  }

  const pan = useBoardPan(
    {
      maxPointers: 1,
      activateAfterLongPress: 140,
      onTouchesDown: (event) => {
        "worklet";
        const finger = event.allTouches[0];
        const id =
          finger && nearestPoint(finger.x, finger.y, size, perspective);
        if (
          event.numberOfTouches !== 1 ||
          !id ||
          !targets[id] ||
          systemEdge(finger.absoluteX, width)
        ) {
          interrupted.set(true);
          GestureStateManager.fail(event.handlerTag);
        } else {
          interrupted.set(false);
        }
      },
      onActivate: (event) => {
        "worklet";
        const id = nearestPoint(
          event.x - event.translationX,
          event.y - event.translationY,
          size,
          perspective,
        );
        if (!id || !targets[id] || interrupted.get()) return;
        cancelAnimation(lift);
        x.set(event.x);
        y.set(event.y);
        source.set(id);
        visible.set(1);
        lift.set(reducedMotion ? 0 : withTiming(1, { duration: 80 }));
        scheduleOnRN(begin, id);
      },
      onUpdate: (event) => {
        "worklet";
        if (!source.get()) return;
        x.set(event.x);
        y.set(event.y);
      },
      onDeactivate: (event) => {
        "worklet";
        const from = source.get();
        if (!from) return;
        source.set(null);
        const nearest = nearestPoint(event.x, event.y, size, perspective);
        const cancelled = event.canceled || interrupted.get();
        const target =
          cancelled || (nearest && board[nearest])
            ? null
            : nearestPoint(event.x, event.y, size, perspective, targets[from]);
        const end = pointCenter(target ?? from, size, perspective);
        scheduleOnRN(
          finish,
          from,
          target,
          !cancelled && !target && nearest !== from,
        );
        if (reducedMotion) {
          visible.set(0);
          scheduleOnRN(settle);
          return;
        }
        const spring = { dampingRatio: target ? 1 : 0.78, duration: 220 };
        x.set(withSpring(end.x, spring));
        y.set(withSpring(end.y, spring));
        lift.set(
          withTiming(0, { duration: 220 }, (done) => {
            "worklet";
            if (done) {
              visible.set(0);
              scheduleOnRN(settle);
            }
          }),
        );
      },
    },
    source,
  );

  return (
    <GestureHandlerRootView style={StyleSheet.absoluteFill} accessible={false}>
      <GestureDetector gesture={pan}>{children}</GestureDetector>
      <Animated.View
        testID="board-drag-stone"
        pointerEvents="none"
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        style={[
          {
            position: "absolute",
            left: 0,
            top: 0,
            width: pad * 2,
            height: pad * 2,
          },
          style,
        ]}
      >
        <StoneSprite
          x={pad}
          y={pad}
          scale={scale}
          player={getActingPlayer(state)}
          lifted={!reducedMotion}
          Stone={Stone}
        />
      </Animated.View>
    </GestureHandlerRootView>
  );
}
