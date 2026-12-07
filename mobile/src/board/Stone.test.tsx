import { PIECE_RADIUS } from "@shaxda/board";
import { render } from "@testing-library/react-native";
import { Circle, RadialGradient } from "@shopify/react-native-skia";
import { palette } from "../theme/colors";
import { Socket, Stone } from "./Stone";

jest.mock("@shopify/react-native-skia", () => ({
  Circle: jest.fn(() => null),
  RadialGradient: () => null,
  vec: (x: number, y: number) => ({ x, y }),
}));

test("recessed sockets are at most three fifths the radius of a stone", async () => {
  await render(<Socket cx={40} cy={40} scale={3} />);
  const radii = jest.mocked(Circle).mock.calls.map(([props]) => props.r);
  expect(radii.length).toBeGreaterThan(0);
  expect(Math.max(...radii.map(Number))).toBeLessThanOrEqual(
    PIECE_RADIUS * 3 * 0.6,
  );
});

test("Ebony carries a light carved ring and Maple carries a dark pip", async () => {
  const screen = await render(<Stone cx={40} cy={40} scale={1} player="A" />);
  const lastCircle = () => jest.mocked(Circle).mock.calls.at(-1)?.[0];
  expect(lastCircle()).toMatchObject({
    style: "stroke",
    color: palette.cream,
    r: 2.4,
  });
  await screen.rerender(<Stone cx={40} cy={40} scale={1} player="B" />);
  expect(lastCircle()).toMatchObject({ color: palette.walnut, r: 0.85 });
});

test("lifting enlarges and softens the shadow beneath the stone", async () => {
  const circle = jest.mocked(Circle);
  circle.mockClear();
  const stone = await render(<Stone cx={40} cy={40} scale={1} player="A" />);
  const resting = circle.mock.calls[0][0];
  circle.mockClear();
  await stone.rerender(<Stone cx={40} cy={40} scale={1} player="A" lifted />);
  const shadow = circle.mock.calls[0][0];
  expect(shadow.children).toMatchObject({
    type: RadialGradient,
    props: { colors: [palette.theme, palette.theme, palette.theme + "00"] },
  });
  expect(Number(shadow.r)).toBeGreaterThan(Number(resting.r));
  if (!("cy" in shadow && "cy" in resting))
    throw new Error("Expected centered shadow circles");
  expect(Number(shadow.cy)).toBeGreaterThan(Number(resting.cy));
  expect(Number(shadow.opacity)).toBeGreaterThan(Number(resting.opacity));
});
