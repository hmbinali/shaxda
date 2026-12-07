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

it("yields once per admitted position, including zero at an expired deadline", () => {
  const state = createInitialState("B");
  for (const budget of [0, 1, 128]) {
    const steps = chooseAction(
      state,
      { level: "adag", seed: 3, maxNodes: budget },
      "sliced",
    );
    expect(Array.from(steps)).toHaveLength(budget);
  }
  const expired = chooseAction(
    state,
    { level: "adag", seed: 3, timeBudgetMs: 0 },
    "sliced",
  );
  expect(expired.next().done).toBe(true);
});
