import { useLayoutEffect, useRef } from "react";
import { scheduleOnRN, scheduleOnUI } from "react-native-worklets";
import type { BoardProps } from "../board/types";
import { newSample, recordFrame, type Sample } from "./devDragProbe";
import { probeLog } from "./probeLog";

/** Long enough for the 240 ms flight, the 360 ms jare glow and the commit. */
export const ACTION_WINDOW_MS = 600;
/** Ends the sample even if the clock stalls, as it does under fake timers. */
const MAX_FRAMES = 160;

type Kind = "place" | "move" | "capture" | "jare" | "resign";

function kindOf(event: NonNullable<BoardProps["lastAction"]>): Kind {
  if (event.formedJare) return "jare";
  const { type } = event.action;
  return type === "removeInitial" ? "capture" : type;
}

function report(kind: Kind, thread: "js" | "ui", sample: Sample, extra = "") {
  const mean =
    sample.frames < 2 ? "na" : (sample.total / (sample.frames - 1)).toFixed(1);
  probeLog(
    `[feel] action kind=${kind} thread=${thread}${extra} frames=${sample.frames} meanIntervalMs=${mean} maxGapMs=${sample.maxGap.toFixed(1)} maxGapAtMs=${sample.maxGapAt.toFixed(0)} dropped60=${sample.dropped60} dropped120=${sample.dropped120}`,
  );
}

function sampleUiThread(kind: Kind, windowMs: number, maxFrames: number) {
  "worklet";
  let sample = newSample(performance.now());
  function frame(timestamp: number) {
    const now = performance.now();
    recordFrame(sample, timestamp, now);
    if (now - sample.start < windowMs && sample.frames < maxFrames) {
      requestAnimationFrame(frame);
      return;
    }
    sample = { ...sample };
    scheduleOnRN(report, kind, "ui", sample, "");
  }
  requestAnimationFrame(frame);
}

// Only loaded by the development or profiling branch of Board. It samples both threads for
// a fixed window after each new action: the UI thread drives the native
// flight and glow, the JS thread re-renders the Skia board. The first JS frame
// interval includes the commit of the new position.
function useFrameProbe(lastAction: BoardProps["lastAction"]) {
  const seen = useRef(lastAction?.nonce);
  useLayoutEffect(() => {
    if (!lastAction || lastAction.nonce === seen.current) return;
    seen.current = lastAction.nonce;
    const kind = kindOf(lastAction);
    scheduleOnUI(sampleUiThread, kind, ACTION_WINDOW_MS, MAX_FRAMES);
    const sample = newSample(performance.now());
    let request = 0;
    function frame(timestamp: number) {
      const now = performance.now();
      recordFrame(sample, timestamp, now);
      if (now - sample.start < ACTION_WINDOW_MS && sample.frames < MAX_FRAMES) {
        request = requestAnimationFrame(frame);
        return;
      }
      report(kind, "js", sample);
    }
    request = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(request);
  }, [lastAction]);
}

// Jest drives fake frames, so the sampling loops stay out of tests.
export const useActionFrameProbe =
  process.env.NODE_ENV === "test" ? () => {} : useFrameProbe;
