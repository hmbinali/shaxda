import { chooseAction, type AiLevel } from "@shaxda/ai";
import type { GameAction, GameState } from "@shaxda/game-engine";
import type { AiMoveTiming } from "./aiTiming";

// Trial limits for the device run. The AI1 arena compares this node budget;
// the wall cap includes time spent yielding to input between slices.
export const computerBudget = { maxNodes: 20_000, timeBudgetMs: 750 } as const;
const sliceMs = 5;
const nodesPerSlice = 128;

export function scheduleComputerMove(
  state: GameState,
  level: AiLevel,
  seed: number,
  onMove: (action: GameAction) => void,
  timing?: AiMoveTiming,
): () => void {
  const now = () => performance.now();
  const search = chooseAction(
    state,
    { level, seed, ...computerBudget, now },
    "sliced",
  );
  function runSlice() {
    const start = now();
    let positions = 0;
    let result = search.next();
    while (!result.done) {
      positions++;
      if (positions >= nodesPerSlice || now() - start >= sliceMs) break;
      result = search.next();
    }
    if (__DEV__ && timing) {
      const end = now();
      timing.slice(positions, end - start);
      if (result.done) timing.finish(end);
    }
    if (result.done) {
      onMove(result.value);
      return;
    }
    timer = setTimeout(runSlice, 0);
  }
  let timer = setTimeout(runSlice, 0);
  return () => clearTimeout(timer);
}
