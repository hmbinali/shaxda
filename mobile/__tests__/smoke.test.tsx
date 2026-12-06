import { createInitialState, legalActions } from "@shaxda/game-engine";
import { gameStateSchema } from "@shaxda/shared";
import { render } from "@testing-library/react-native";
import SmokeScreen from "../app/index";

test("shows the Somali ready message and the opening player's stones", async () => {
  const screen = await render(<SmokeScreen />);

  expect(screen.getByText("Shaxda waa diyaar")).toBeVisible();
  expect(screen.getByText("Waxaad haysataa 12 dhagax.")).toBeVisible();
});

test("the shared contract accepts the engine's opening position", () => {
  const state = createInitialState("B");
  expect(gameStateSchema.parse(state)).toEqual(state);
  expect(
    legalActions(state).filter((action) => action.type === "place"),
  ).toHaveLength(24);
});
