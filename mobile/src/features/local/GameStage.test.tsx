import { fireEvent, render } from "@testing-library/react-native";
import { Text } from "react-native";
import { initialRemovalFixture } from "@shaxda/shared";
import { GameStage } from "./GameStage";
import MatchBoard from "./MatchBoard";

jest.mock("@react-native-async-storage/async-storage", () =>
  jest.requireActual(
    "@react-native-async-storage/async-storage/jest/async-storage-mock",
  ),
);

function layout(width: number, height: number) {
  return { nativeEvent: { layout: { x: 0, y: 0, width, height } } };
}

test("the board takes the height the seats and trays leave", async () => {
  const board = jest.fn((size: number) => <Text>{size}</Text>);
  const screen = await render(
    <GameStage
      top={<Text>far</Text>}
      bottom={<Text>near</Text>}
      board={board}
    />,
  );
  await fireEvent(
    screen.getByTestId("game-seat-top"),
    "layout",
    layout(370, 70),
  );
  await fireEvent(
    screen.getByTestId("game-seat-bottom"),
    "layout",
    layout(370, 60),
  );
  // Wide and tall: the width decides.
  await fireEvent(screen.getByTestId("game-area"), "layout", layout(370, 640));
  expect(board).toHaveBeenLastCalledWith(370);
  // Short: 430 - 70 - 60 - 40 for the two trays.
  await fireEvent(screen.getByTestId("game-area"), "layout", layout(370, 430));
  expect(board).toHaveBeenLastCalledWith(260);
  // A tablet: the board stops at its largest size.
  await fireEvent(screen.getByTestId("game-area"), "layout", layout(900, 1100));
  expect(board).toHaveBeenLastCalledWith(580);
});

test("a game page does not scroll and opens its menu over the page", async () => {
  const screen = await render(
    <MatchBoard
      position={{ state: initialRemovalFixture, lastAction: null }}
      onAction={jest.fn()}
      onNewGame={jest.fn()}
    />,
  );
  expect(JSON.stringify(screen.toJSON())).not.toContain("ScrollView");
  expect(screen.queryByTestId("match-menu")).toBeNull();
  const details = screen.getByRole("button", { expanded: false });
  await fireEvent.press(details);
  expect(screen.getByTestId("match-menu")).toBeVisible();
  await fireEvent.press(screen.getByTestId("game-menu-backdrop"));
  expect(screen.queryByTestId("match-menu")).toBeNull();
});
