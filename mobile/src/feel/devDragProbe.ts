import { useLayoutEffect } from "react";
import { usePanGesture as useNativePan } from "react-native-gesture-handler";
import { useSharedValue, type SharedValue } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import type { PointId } from "@shaxda/game-engine";
import { probeLog } from "./probeLog";

type PanConfig = NonNullable<Parameters<typeof useNativePan>[0]>;
type End = "release" | "cancel";

export function newSample(start: number) {
  "worklet";
  return {
    start,
    frames: 0,
    previousFrame: 0,
    lastObserved: start,
    total: 0,
    maxGap: 0,
    /** Milliseconds from the start to the end of the longest gap. */
    maxGapAt: 0,
    dropped60: 0,
    dropped120: 0,
  };
}
export type Sample = ReturnType<typeof newSample>;

function addGap(sample: Sample, ms: number, partial: boolean, end: number) {
  "worklet";
  // Touch boundaries can fall anywhere between vsyncs. Count only full
  // missed deadlines there; use the nearest refresh multiple between frames.
  const slots = partial ? Math.floor : Math.round;
  sample.dropped60 += Math.max(0, slots((ms * 60) / 1000) - 1);
  sample.dropped120 += Math.max(0, slots((ms * 120) / 1000) - 1);
  if (ms > sample.maxGap) {
    sample.maxGap = ms;
    sample.maxGapAt = end - sample.start;
  }
}

export function recordFrame(
  sample: Sample,
  timestamp: number,
  observed: number,
) {
  "worklet";
  if (sample.frames === 0) {
    addGap(sample, observed - sample.start, true, observed);
  } else {
    const delta = timestamp - sample.previousFrame;
    if (delta <= 0) return;
    addGap(sample, delta, false, observed);
    sample.total += delta;
  }
  sample.frames++;
  sample.previousFrame = timestamp;
  sample.lastObserved = observed;
}

function report(end: End, sample: Sample, duration: number) {
  const mean =
    sample.frames < 2 ? "na" : (sample.total / (sample.frames - 1)).toFixed(1);
  probeLog(
    `[feel] drag end=${end} durationMs=${duration.toFixed(1)} frames=${sample.frames} meanIntervalMs=${mean} maxGapMs=${sample.maxGap.toFixed(1)} maxGapAtMs=${sample.maxGapAt.toFixed(0)} dropped60=${sample.dropped60} dropped120=${sample.dropped120}`,
  );
}

// Only loaded by the development or profiling branch of MovementInput. Its callbacks wrap
// the same native recognizer, including cancelled and interrupted gestures.
export function useMeasuredPan(
  config: PanConfig,
  source: SharedValue<PointId | null>,
) {
  const sample = useSharedValue<Sample | null>(null);
  const request = useSharedValue(0);
  const disposed = useSharedValue(false);
  useLayoutEffect(() => {
    disposed.set(false);
    return () => disposed.set(true);
  }, [disposed]);

  function finish(end: End) {
    "worklet";
    const current = sample.get();
    if (!current) return;
    const now = performance.now();
    const result = { ...current };
    addGap(result, now - result.lastObserved, true, now);
    sample.set(null);
    cancelAnimationFrame(request.get());
    scheduleOnRN(report, end, result, now - result.start);
  }
  const { onActivate, onDeactivate } = config;
  // The Worklets transform cannot auto-annotate a spread gesture config.
  // Both wrapped callbacks below carry their explicit worklet directive.
  return useNativePan({
    ...config,
    onActivate: (event) => {
      "worklet";
      onActivate?.(event);
      if (!source.get()) return;
      finish("cancel");
      sample.set(newSample(performance.now()));
      function frame(timestamp: number) {
        if (disposed.get()) {
          finish("cancel");
          return;
        }
        const current = sample.get();
        if (!current) return;
        const next = { ...current };
        recordFrame(next, timestamp, performance.now());
        sample.set(next);
        request.set(requestAnimationFrame(frame));
      }
      request.set(requestAnimationFrame(frame));
    },
    onDeactivate: (event) => {
      "worklet";
      finish(event.canceled ? "cancel" : "release");
      onDeactivate?.(event);
    },
  });
}
