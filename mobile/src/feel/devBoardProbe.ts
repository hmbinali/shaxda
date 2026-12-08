import { useLayoutEffect, useRef, useState } from "react";
import { probeLog } from "./probeLog";

// Only loaded by the development or profiling branch of Board.
export function useBoardRenderProbe(size: number) {
  const [started] = useState(() => performance.now());
  const reported = useRef(false);
  useLayoutEffect(() => {
    if (size <= 0 || reported.current) return;
    reported.current = true;
    probeLog(
      `[feel] board firstRenderMs=${(performance.now() - started).toFixed(1)}`,
    );
  }, [size, started]);
}
