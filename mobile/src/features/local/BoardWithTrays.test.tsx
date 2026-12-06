import { applyAction } from "@shaxda/game-engine";
import { initialRemovalFixture, learningFixtures } from "@shaxda/shared";
import { fireEvent, render } from "@testing-library/react-native";
import { Board } from "@/board";
import { BoardWithTrays } from "./BoardWithTrays";

jest.mock("@/board", () => ({ Board: jest.fn(() => null) }));

const props = {
  state: initialRemovalFixture,
  size: 300,
  selected: null,
  interactive: true,
};

test("measured tray centers stay relative to the board after relayout", async () => {
  const screen = await render(<BoardWithTrays {...props} />);
  const centers = () =>
    jest.mocked(Board).mock.lastCall?.[0].captureTrayCenters;
  async function layout(
    id: string,
    x: number,
    y: number,
    width: number,
    height: number,
  ) {
    await fireEvent(
      screen.getByTestId(id, { includeHiddenElements: true }),
      "layout",
      {
        nativeEvent: { layout: { x, y, width, height } },
      },
    );
  }
  await layout("capture-tray-B", 18, 8, 100, 16);
  expect(centers()).toEqual({});
  await layout("board-origin", 10, 30, 300, 300);
  expect(centers()).toEqual({ B: { x: 58, y: -14 } });
  await layout("capture-tray-A", 93, 334, 110, 18);
  expect(centers()).toEqual({ B: { x: 58, y: -14 }, A: { x: 138, y: 313 } });

  await screen.rerender(<BoardWithTrays {...props} size={260} />);
  await layout("board-origin", 20, 34, 260, 260);
  await layout("capture-tray-A", 65, 298, 110, 18);
  expect(centers()).toEqual({ B: { x: 48, y: -18 }, A: { x: 100, y: 273 } });
});

test.each([
  {
    state: initialRemovalFixture,
    action: { type: "removeInitial", point: "O1", player: "B" },
    owner: "A",
    before: 0,
  },
  {
    state: learningFixtures.repeatedJareFormed,
    action: { type: "capture", point: "M1", player: "A" },
    owner: "B",
    before: 1,
  },
] as const)(
  "$action.type adds a stone to the removed seat's tray",
  async ({ state, action, owner, before }) => {
    const screen = await render(<BoardWithTrays {...props} state={state} />);
    const stoneCount = (seat: string) =>
      screen.getByTestId(`capture-tray-${seat}`, {
        includeHiddenElements: true,
      }).children.length;
    const otherBefore = stoneCount(action.player);
    expect(stoneCount(owner)).toBe(before);
    const result = applyAction(state, action);
    if (!result.ok) throw new Error(result.error);
    await screen.rerender(<BoardWithTrays {...props} state={result.state} />);
    expect(stoneCount(owner)).toBe(before + 1);
    expect(stoneCount(action.player)).toBe(otherBefore);
  },
);
