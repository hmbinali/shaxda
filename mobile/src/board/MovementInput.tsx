import { buildBoardView, BOARD_VIEWBOX_SIZE } from "@shaxda/board";
import type { PointId } from "@shaxda/game-engine";
import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
} from "react";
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
import { haptic, playSound } from "../feel";
import type { BoardInputProps } from "./BoardInput";
import { nearestPoint, pointCenter } from "./geometry";
import { StoneSprite } from "./StoneSprite";

export function MovementInput({
  state,
  size,
  perspective,
  selected,
  movable,
  muted,
  reducedMotion,
  onLift,
  onDrop,
  onPress,
  cancelTap,
  children,
}: BoardInputProps & { cancelTap: () => void; children: ReactElement }) {
  const { width } = useWindowDimensions();
  const sources = useMemo(() => Array.from(movable), [movable]);
  const [floating, setFloating] = useState<PointId | null>(null);
  const active = useRef<{ source: PointId; targets: PointId[] } | null>(null);
  const mounted = useRef(false);
  useLayoutEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      active.current = null;
    };
  }, []);

  const dx = useSharedValue(0);
  const dy = useSharedValue(0);
  const lift = useSharedValue(0);
  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: dx.get() },
      { translateY: dy.get() - lift.get() * 10 },
    ],
  }));

  function begin(source: PointId) {
    if (!mounted.current) return;
    cancelTap();
    const targets = buildBoardView(state, { selected: source })
      .points.filter((p) => p.isLegalHint)
      .map((p) => p.id);
    active.current = { source, targets };
    setFloating(source);
    onLift(source);
    if (source !== selected) onPress?.(source);
    else if (!muted) void haptic("select");
  }

  function putDown() {
    if (mounted.current && !active.current) {
      setFloating(null);
      onLift(null);
    }
  }
  function finish(x: number, y: number, cancelled: boolean) {
    const held = active.current;
    if (!mounted.current || !held) return;
    active.current = null;
    const nearest = nearestPoint(x, y, size, perspective);
    const target =
      cancelled || (nearest && state.board[nearest])
        ? null
        : nearestPoint(x, y, size, perspective, held.targets);
    if (target) {
      onDrop(held.source, target);
      onPress?.(target);
    } else if (!cancelled && nearest !== held.source && !muted) {
      void haptic("invalid");
      playSound("invalid");
    }
    if (reducedMotion) {
      putDown();
      return;
    }
    const from = pointCenter(held.source, size, perspective);
    const to = target ? pointCenter(target, size, perspective) : from;
    const spring = { dampingRatio: target ? 1 : 0.78, duration: 220 };
    dx.set(withSpring(to.x - from.x, spring));
    dy.set(withSpring(to.y - from.y, spring));
    lift.set(
      withTiming(0, { duration: 220 }, (done) => {
        "worklet";
        if (done) scheduleOnRN(putDown);
      }),
    );
  }

  const pan = usePanGesture({
    maxPointers: 1,
    activateAfterLongPress: 140,
    onTouchesDown: (event) => {
      "worklet";
      const finger = event.allTouches[0];
      const source =
        finger && nearestPoint(finger.x, finger.y, size, perspective);
      if (
        event.numberOfTouches !== 1 ||
        !source ||
        !sources.includes(source) ||
        finger.absoluteX < 16 ||
        finger.absoluteX > width - 16
      )
        GestureStateManager.fail(event.handlerTag);
    },
    onActivate: (event) => {
      "worklet";
      const source = nearestPoint(
        event.x - event.translationX,
        event.y - event.translationY,
        size,
        perspective,
      );
      if (!source || !sources.includes(source)) return;
      cancelAnimation(lift);
      dx.set(event.translationX);
      dy.set(event.translationY);
      lift.set(reducedMotion ? 0 : 1);
      scheduleOnRN(begin, source);
    },
    onUpdate: (event) => {
      "worklet";
      dx.set(event.translationX);
      dy.set(event.translationY);
    },
    onDeactivate: (event) => {
      "worklet";
      scheduleOnRN(finish, event.x, event.y, event.canceled);
    },
  });

  const origin = floating && pointCenter(floating, size, perspective);
  const player = floating && state.board[floating];
  return (
    <GestureHandlerRootView style={StyleSheet.absoluteFill} accessible={false}>
      <GestureDetector gesture={pan}>{children}</GestureDetector>
      {origin && player && (
        <Animated.View
          pointerEvents="none"
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
          style={[StyleSheet.absoluteFill, style]}
        >
          <StoneSprite
            {...origin}
            scale={(size / BOARD_VIEWBOX_SIZE) * (reducedMotion ? 1 : 1.08)}
            player={player}
            lifted={!reducedMotion}
          />
        </Animated.View>
      )}
    </GestureHandlerRootView>
  );
}
