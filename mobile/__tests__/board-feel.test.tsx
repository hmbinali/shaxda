import { createInitialState, type GameAction } from "@shaxda/game-engine";
import { render } from "@testing-library/react-native";
import { Board } from "../src/board";
import { haptic, playSound } from "../src/feel";

jest.mock("../src/feel", () => ({
  haptic: jest.fn(() => Promise.resolve()),
  playSound: jest.fn(),
}));

const state = createInitialState("A");
const place: GameAction = { type: "place", player: "A", point: "M2" };

function board(nonce: number, invalidNonce: number, muted?: boolean) {
  return (
    <Board
      state={state}
      selected={null}
      interactive
      size={300}
      lastAction={{ action: place, formedJare: false, nonce }}
      invalidNonce={invalidNonce}
      muted={muted}
    />
  );
}

beforeEach(() => jest.clearAllMocks());

test("a new nonce plays its haptic and sound once", async () => {
  const screen = await render(board(1, 0));
  expect(playSound).not.toHaveBeenCalled();

  await screen.rerender(board(2, 1));
  expect(haptic).toHaveBeenCalledWith("place");
  expect(playSound).toHaveBeenCalledWith("place");
  expect(haptic).toHaveBeenCalledWith("invalid");
  expect(playSound).toHaveBeenCalledWith("invalid");
  expect(playSound).toHaveBeenCalledTimes(2);
});

test("a muted board stays silent and does not replay on unmute", async () => {
  const screen = await render(board(1, 0, true));
  await screen.rerender(board(2, 1, true));
  expect(haptic).not.toHaveBeenCalled();
  expect(playSound).not.toHaveBeenCalled();

  await screen.rerender(board(2, 1, false));
  expect(haptic).not.toHaveBeenCalled();
  expect(playSound).not.toHaveBeenCalled();
});
