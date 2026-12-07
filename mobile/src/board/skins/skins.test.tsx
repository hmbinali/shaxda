import { BOARD_LINES, PIECE_RADIUS, POINT_COORDS } from "@shaxda/board";
import { createInitialState } from "@shaxda/game-engine";
import { render } from "@testing-library/react-native";
import { Board } from "../Board";
import { boardLinesPath } from "./alwaax";
import { boardSkins, resolveSkins, stoneSkins } from "./index";

jest.mock(
  "@shopify/react-native-skia",
  () => jest.requireActual("../testing/skiaHosts").skiaHosts,
);
let mockReduced = false;
jest.mock("../../feel/useReducedMotion", () => ({
  useReducedMotion: () => mockReduced,
}));
jest.mock("../../feel", () => ({ haptic: jest.fn(), playSound: jest.fn() }));
jest.mock("../../feel/sound", () => ({ preloadSounds: jest.fn() }));
jest.mock("../../feel/preferences", () => ({ loadFeelPreferences: jest.fn() }));

beforeEach(() => {
  mockReduced = false;
});

const points = Object.values(POINT_COORDS);

describe.each(Object.values(boardSkins))("the $id surface", (skin) => {
  async function draw() {
    return (await render(<skin.Surface />)).container;
  }
  test("draws a recessed socket on all 24 points, smaller than a stone", async () => {
    const tree = await draw();
    for (const { x, y } of points) {
      const sockets = tree.queryAll(
        (node) =>
          node.type === "skCircle" &&
          node.props.cx === x &&
          node.props.cy === y,
      );
      expect(sockets.length).toBeGreaterThan(0);
      for (const socket of sockets)
        expect(socket.props.r).toBeLessThanOrEqual(PIECE_RADIUS * 0.6);
    }
  });
  test("draws every board line", async () => {
    const tree = await draw();
    const lines = tree.queryAll((node) => node.type === "skLine");
    const paths = tree
      .queryAll((node) => node.type === "skPath")
      .map((node) => String(node.props.path));
    for (const { a, b } of BOARD_LINES) {
      const [p, q] = [POINT_COORDS[a], POINT_COORDS[b]];
      const asLine = lines.some(
        ({ props }) =>
          props.p1.x === p.x &&
          props.p1.y === p.y &&
          props.p2.x === q.x &&
          props.p2.y === q.y,
      );
      const asPath = paths.some((path) =>
        path.includes(`M ${p.x} ${p.y} L ${q.x} ${q.y}`),
      );
      expect(asLine || asPath).toBe(true);
    }
  });
});

test("Alwaax draws its lines as one path, so crossings do not darken", () => {
  expect(boardLinesPath.match(/M /g)).toHaveLength(BOARD_LINES.length);
});

test("an unknown or missing pair falls back to Asal and Qori", () => {
  expect(resolveSkins()).toEqual({
    board: boardSkins.asal,
    stones: stoneSkins.qori,
  });
  const future = { board: "future-board", stones: "future-stones" } as const;
  // @ts-expect-error A newer catalog can supply IDs unknown to this build.
  expect(resolveSkins(future)).toEqual(resolveSkins());
  expect(resolveSkins({ board: "alwaax", stones: "qori" }).board).toBe(
    boardSkins.alwaax,
  );
});

const board = {
  state: createInitialState("A"),
  selected: null,
  interactive: false,
  muted: true,
  size: 300,
} as const;
const noise = (tree: Awaited<ReturnType<typeof render>>) =>
  tree.container.queryAll((node) => node.type === "skFractalNoise");

test("the board draws the equipped board and cross-fades from the last one", async () => {
  const screen = await render(<Board {...board} />);
  expect(noise(screen)).toHaveLength(0);
  expect(screen.queryByTestId("board-skin-fade")).toBeNull();
  await screen.rerender(
    <Board {...board} skin={{ board: "alwaax", stones: "qori" }} />,
  );
  // Alwaax underneath; the fading Asal on top has no noise.
  expect(noise(screen)).toHaveLength(1);
  expect(
    screen.queryByTestId("board-skin-fade", { includeHiddenElements: true }),
  ).not.toBeNull();
});

test("under reduced motion the board swaps skins at once", async () => {
  mockReduced = true;
  const screen = await render(<Board {...board} />);
  await screen.rerender(
    <Board {...board} skin={{ board: "alwaax", stones: "qori" }} />,
  );
  expect(noise(screen)).toHaveLength(1);
  expect(
    screen.queryByTestId("board-skin-fade", { includeHiddenElements: true }),
  ).toBeNull();
});
