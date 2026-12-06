import { createInitialState } from "@shaxda/game-engine";
import { render } from "@testing-library/react-native";
import { Animated } from "react-native";
import { PlayerTurnRing } from "./PlayerTurnRing";

jest.mock("./useReducedMotion", () => ({ useReducedMotion: () => false }));

test("a rail lights the acting seat and clears at game end", async () => {
  const timing = jest.spyOn(Animated, "timing");
  try {
    const state = createInitialState("B");
    const screen = await render(<PlayerTurnRing state={state} player="A" />);
    expect(timing.mock.lastCall?.[1].toValue).toBe(0);
    await screen.rerender(<PlayerTurnRing state={state} player="B" />);
    expect(timing.mock.lastCall?.[1].toValue).toBe(1);
    await screen.rerender(
      <PlayerTurnRing
        state={{ ...state, phase: "gameOver", winner: "B" }}
        player="B"
      />,
    );
    expect(timing.mock.lastCall?.[1].toValue).toBe(0);
  } finally {
    timing.mockRestore();
  }
});
