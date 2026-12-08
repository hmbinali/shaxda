import { fireEvent, render, within } from "@testing-library/react-native";
import { StyleSheet, Text } from "react-native";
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

test("the open menu takes the place of the controls, in one row, and leaves the near seat in view", async () => {
  const screen = await render(
    <MatchBoard
      position={{ state: initialRemovalFixture, lastAction: null }}
      onAction={jest.fn()}
      onNewGame={jest.fn()}
    />,
  );
  const style = (id: string) =>
    StyleSheet.flatten(screen.getByTestId(id).props.style);
  expect(style("game-controls").opacity).toBeUndefined();
  await fireEvent.press(screen.getByRole("button", { expanded: false }));
  // The menu starts where the page's own bottom padding ends, which is
  // where the controls start: it is not stacked above them.
  expect(style("game-menu").bottom).toBe(style("game-stage").paddingBottom);
  expect(style("game-controls").opacity).toBe(0);
  // The menu button is still there for a screen reader to close the menu.
  expect(screen.getByRole("button", { expanded: true })).toBeTruthy();
  const items = within(screen.getByTestId("match-menu")).getAllByRole("button");
  expect(items).toHaveLength(2);
  expect(StyleSheet.flatten(items[0].parent!.props.style)).toMatchObject({
    flexDirection: "row",
    flexWrap: "wrap",
  });
  await fireEvent.press(screen.getByTestId("game-menu-backdrop"));
  expect(style("game-controls").opacity).toBeUndefined();
});
