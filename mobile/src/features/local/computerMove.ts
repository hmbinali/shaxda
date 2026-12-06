import { chooseAction, type AiLevel } from "@shaxda/ai";
import type { GameAction, GameState } from "@shaxda/game-engine";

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
): () => void {
  const now = () => performance.now();
  const search = chooseAction(
    state,
    { level, seed, ...computerBudget, now },
    "sliced",
  );
  function runSlice() {
    const deadline = now() + sliceMs;
    for (let node = 0; node < nodesPerSlice; node++) {
      const result = search.next();
      if (result.done) {
        onMove(result.value);
        return;
      }
      if (now() >= deadline) break;
    }
    timer = setTimeout(runSlice, 0);
  }
  let timer = setTimeout(runSlice, 0);
  return () => clearTimeout(timer);
}
