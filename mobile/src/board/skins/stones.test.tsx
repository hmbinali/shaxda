import { PIECE_RADIUS } from "@shaxda/board";
import { STONE_IDS, type StoneId } from "@shaxda/shared/progression-view";
import { render } from "@testing-library/react-native";
import { resolveSkins, stoneSkins } from "./index";

jest.mock(
  "@shopify/react-native-skia",
  () => jest.requireActual("../testing/skiaHosts").skiaHosts,
);

// Radius identifies the seat mark among rims, glints, flecks and craters.
// Qori uses board units; the other drawings retain their artboard units.
const cueRadii: Record<StoneId, [ring: number, dot: number]> = {
  qori: [2.4, 0.85],
  quruurux: [26, 8.5],
  dhoobo: [26, 12],
  aleel: [7.5, 6],
  kuul: [29, 12],
  foox: [23, 8.5],
  quraarad: [26, 8.5],
  luul: [25, 7.5],
  xiddig: [30, 9],
  dahab: [24, 9],
};

function rgb(hex: string) {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
}

function luminance(rgb: number[]) {
  const [r, g, b] = rgb.map((v) =>
    v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

test("each catalog id resolves to its own stone artwork", () => {
  expect(Object.keys(stoneSkins).sort()).toEqual([...STONE_IDS].sort());
  const drawings = STONE_IDS.map((id) => {
    const { stones } = resolveSkins({ board: "asal", stones: id });
    expect(stones.id).toBe(id);
    expect(stones).toBe(stoneSkins[id]);
    return stones.Stone;
  });
  expect(new Set(drawings).size).toBe(10);
});

describe.each(STONE_IDS)("%s stones", (id) => {
  const { Stone } = stoneSkins[id];
  test("A has a contrasting stroked ring and B a contrasting filled dot on the lighter body", async () => {
    const screen = await render(<Stone cx={0} cy={0} scale={1} player="A" />);
    const bodyLuminance = [];
    for (const player of ["A", "B"] as const) {
      if (player === "B")
        await screen.rerender(<Stone cx={0} cy={0} scale={1} player="B" />);
      const ring = player === "A";
      const radius = cueRadii[id][ring ? 0 : 1];
      const cy =
        id === "aleel" ? (ring ? -29 : -30) : id === "dhoobo" && ring ? -1 : 0;
      const marks = screen.container.queryAll(
        ({ type, props }) =>
          type === "skCircle" &&
          props.cx === 0 &&
          props.cy === cy &&
          props.r === radius &&
          (props.style ?? "fill") === (ring ? "stroke" : "fill"),
      );
      expect(marks).toHaveLength(1);
      const mark = marks[0].props;
      if (ring) expect(mark.strokeWidth).toBeGreaterThan(0);

      // Composite the mark over this body's middle gradient stop to catch
      // faint marks as well as a dark-on-dark or light-on-light palette.
      const [face] = screen.container.queryAll(
        (node) => node.type === "skRadialGradient",
      );
      const body = rgb(face.props.colors[1]);
      const ink = rgb(mark.color);
      const opacity = mark.opacity ?? 1;
      const faceL = luminance(body);
      const markL = luminance(
        ink.map((v, i) => v * opacity + body[i] * (1 - opacity)),
      );
      const lighter = ring ? markL : faceL;
      const darker = ring ? faceL : markL;
      expect((lighter + 0.05) / (darker + 0.05)).toBeGreaterThanOrEqual(3);
      bodyLuminance.push(faceL);
    }
    expect(bodyLuminance[0]).toBeLessThan(bodyLuminance[1]);
  });

  test("lifting enlarges, lowers and softens only the shadow", async () => {
    const position = { cx: 49, cy: 31, scale: 3.5, player: "B" } as const;
    const screen = await render(<Stone {...position} />);
    const shadow = () =>
      screen.container.queryAll((node) => node.type === "skCircle")[0];
    const face = () => screen.container.toJSON()?.children.slice(1);
    const restingFace = face();
    const resting = shadow().props;
    expect(resting.r).toBe(PIECE_RADIUS * position.scale);
    expect(
      shadow().queryAll((node) => node.type === "skRadialGradient"),
    ).toHaveLength(0);
    await screen.rerender(<Stone {...position} lifted />);
    const lifted = shadow();
    expect(face()).toEqual(restingFace);
    expect(lifted.props.r).toBeGreaterThan(resting.r);
    expect(lifted.props.cx).toBe(resting.cx);
    expect(lifted.props.cy).toBeGreaterThan(resting.cy);
    expect(lifted.props.opacity).toBeGreaterThan(resting.opacity);
    const [gradient] = lifted.queryAll(
      (node) => node.type === "skRadialGradient",
    );
    expect(gradient.props.r).toBe(lifted.props.r);
    expect(gradient.props.colors.at(-1)).toBe(resting.color + "00");
  });
});
