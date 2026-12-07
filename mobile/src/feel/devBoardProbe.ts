import { useLayoutEffect, useRef, useState } from "react";

// Only loaded by the development branch of Board.
export function useBoardRenderProbe(size: number) {
  const [started] = useState(() => performance.now());
  const reported = useRef(false);
  useLayoutEffect(() => {
    if (size <= 0 || reported.current) return;
    reported.current = true;
    console.info(
      `[feel] board firstRenderMs=${(performance.now() - started).toFixed(1)}`,
    );
  }, [size, started]);
}
