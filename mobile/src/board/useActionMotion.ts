import { useLayoutEffect, useState } from "react";
import { Animated, Easing } from "react-native";
import type {
  GameAction,
  GameState,
  PlayerId,
  PointId,
} from "@shaxda/game-engine";
import { pointCenter } from "./geometry";
import type { BoardProps } from "./types";

type Location = { x: number; y: number };
export type ReleasedMove = { state: GameState; from: PointId; to: PointId };

export function actionPath(
  action: GameAction,
  size: number,
  perspective: PlayerId,
  trays: BoardProps["captureTrayCenters"],
) {
  switch (action.type) {
    case "move":
      return {
        from: pointCenter(action.from, size, perspective),
        to: pointCenter(action.to, size, perspective),
        player: action.player,
        hidden: action.to,
      };
    case "capture":
    case "removeInitial": {
      const opponent: PlayerId = action.player === "A" ? "B" : "A";
      return {
        from: pointCenter(action.point, size, perspective),
        to: trays?.[opponent] ?? {
          x: size / 2,
          y: opponent === perspective ? size : 0,
        },
        player: opponent,
        hidden: null,
      };
    }
    default:
      return null;
  }
}

type MotionProps = Pick<
  BoardProps,
  "state" | "lastAction" | "perspective" | "captureTrayCenters"
> & { size: number };

export function useActionMotion(
  {
    state,
    lastAction,
    size,
    perspective = "A",
    captureTrayCenters,
  }: MotionProps,
  reduced: boolean,
  released: ReleasedMove | null,
) {
  const [progress] = useState(() => new Animated.Value(0));
  const [frame, setFrame] = useState(() => ({
    nonce: lastAction?.nonce,
    state,
    size,
    perspective,
    flight: null as ReturnType<typeof actionPath>,
  }));
  const resized = size !== frame.size || perspective !== frame.perspective;
  const isNew = lastAction != null && lastAction.nonce !== frame.nonce;
  if (
    isNew ||
    resized ||
    state !== frame.state ||
    (frame.flight && (!lastAction || reduced))
  ) {
    const action = lastAction?.action;
    const dragged =
      action?.type === "move" &&
      released?.state === frame.state &&
      released.from === action.from &&
      released.to === action.to;
    setFrame({
      nonce: lastAction?.nonce ?? frame.nonce,
      state,
      size,
      perspective,
      flight:
        isNew && !resized && !reduced && !dragged
          ? actionPath(lastAction.action, size, perspective, captureTrayCenters)
          : null,
    });
  }

  useLayoutEffect(() => {
    if (!frame.flight) return;
    progress.setValue(0);
    const travel = Animated.timing(progress, {
      toValue: 1,
      duration: frame.flight.hidden ? 170 : 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    travel.start(({ finished }) => {
      if (finished)
        setFrame((current) =>
          current === frame ? { ...frame, flight: null } : current,
        );
    });
    return () => travel.stop();
  }, [frame, progress]);

  const { flight } = frame;
  if (!flight) return null;
  const delta = (axis: keyof Location) =>
    progress.interpolate({
      inputRange: [0, 1],
      outputRange: [0, flight.to[axis] - flight.from[axis]],
    });
  return {
    ...flight,
    transform: [
      { translateX: delta("x") },
      { translateY: delta("y") },
      {
        scale: progress.interpolate({
          inputRange: [0, 1],
          outputRange: [1, flight.hidden ? 1 : 0.55],
        }),
      },
    ],
  };
}
