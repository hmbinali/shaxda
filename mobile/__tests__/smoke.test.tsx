import { createInitialState, legalActions } from "@shaxda/game-engine";
import { gameStateSchema } from "@shaxda/shared";

test("the shared contract accepts the engine's opening position", () => {
  const state = createInitialState("B");
  expect(gameStateSchema.parse(state)).toEqual(state);
  expect(
    legalActions(state).filter((action) => action.type === "place"),
  ).toHaveLength(24);
});
