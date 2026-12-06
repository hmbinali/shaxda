import { createInitialState, type GameAction } from "@shaxda/game-engine";
import {
  act,
  fireEvent,
  render,
  renderHook,
} from "@testing-library/react-native";
import { Board, useBoardSelection } from "../src/board";

jest.mock("expo-haptics");

test("renders one tappable point per board point and reports taps", async () => {
  const onPointPress = jest.fn();
  const screen = await render(
    <Board
      state={createInitialState("A")}
      selected={null}
      interactive
      size={300}
      onPointPress={onPointPress}
    />,
  );

  expect(screen.getAllByRole("button")).toHaveLength(24);
  fireEvent.press(screen.getByTestId("board-point-O1"));
  expect(onPointPress).toHaveBeenCalledWith("O1");
});

test("every hit area is at least 44 points wide on a small board", async () => {
  const screen = await render(
    <Board
      state={createInitialState("A")}
      selected={null}
      interactive
      size={200}
    />,
  );
  const style = screen.getByTestId("board-point-I1").props.style as {
    width: number;
  };
  expect(style.width).toBeGreaterThanOrEqual(44);
});

test("a non-interactive board ignores taps", async () => {
  const onPointPress = jest.fn();
  const screen = await render(
    <Board
      state={createInitialState("A")}
      selected={null}
      interactive={false}
      size={300}
      onPointPress={onPointPress}
    />,
  );
  fireEvent.press(screen.getByTestId("board-point-O1"));
  expect(onPointPress).not.toHaveBeenCalled();
});

test("useBoardSelection turns a placement tap into a legal action", async () => {
  const onAction = jest.fn<void, [GameAction]>();
  const state = createInitialState("A");
  const { result } = await renderHook(() =>
    useBoardSelection(state, { onAction }),
  );

  await act(async () => result.current.onPointPress("M2"));
  expect(onAction).toHaveBeenCalledWith({
    type: "place",
    player: "A",
    point: "M2",
  });
  expect(result.current.invalidNonce).toBe(0);
});

test("useBoardSelection raises invalidNonce on an illegal tap", async () => {
  const onAction = jest.fn();
  const state = createInitialState("A");
  const occupied = {
    ...state,
    board: { ...state.board, M2: "B" as const },
  };
  const { result } = await renderHook(() =>
    useBoardSelection(occupied, { onAction }),
  );

  await act(async () => result.current.onPointPress("M2"));
  expect(onAction).not.toHaveBeenCalled();
  expect(result.current.invalidNonce).toBe(1);
});
