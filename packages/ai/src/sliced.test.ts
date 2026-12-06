import { applyAction, createInitialState } from "@shaxda/game-engine";
import { it, expect } from "vitest";
import { AI_LEVELS, chooseAction } from "./levels";

it.each(AI_LEVELS)(
  "%s can pause between nodes without changing its seeded decision",
  (level) => {
    const state = createInitialState("B");
    for (const seed of [1, 12, 42]) {
      const options = { seed, level, maxNodes: 750 };
      const steps = chooseAction(state, options, "sliced");
      let step = steps.next();
      let yields = 0;
      while (!step.done) {
        yields++;
        step = steps.next();
      }
      expect(yields).toBeGreaterThan(1);
      expect(step.value).toEqual(chooseAction(state, options));
      expect(applyAction(state, step.value).ok).toBe(true);
    }
  },
);

it("resumes after a long pause with the last completed depth inside the wall cap", () => {
  let clock = 0;
  const steps = chooseAction(
    createInitialState("B"),
    { level: "adag", seed: 1, timeBudgetMs: 100, now: () => clock },
    "sliced",
  );
  expect(steps.next().done).toBe(false);
  clock = 101;
  expect(steps.next().done).toBe(true);
});
