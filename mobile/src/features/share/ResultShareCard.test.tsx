import { POINT_COORDS } from "@shaxda/board";
import { BASE_EQUIPPED, drawFixture, winFixture } from "@shaxda/shared";
import { drawAsImage, ImageFormat } from "@shopify/react-native-skia";
import { render } from "@testing-library/react-native";
import { alwaaxColors } from "@/board/skins/alwaax";
import { asalColors } from "@/board/skins/asal";
import { ResultShareCard, renderResultSharePng } from "./ResultShareCard";
import { readResultShareData, type ResultShareInput } from "./resultShare";
import { loadShareFonts } from "./shareFonts";

jest.mock(
  "@shopify/react-native-skia",
  () => jest.requireActual("./testing/shareSkia").shareSkia,
);

const input = {
  state: winFixture,
  seat: "A",
  outcome: "win",
  username: "loox_7",
  equipped: { board: "alwaax", stones: "luul" },
  rated: true,
} satisfies ResultShareInput;

async function draw(result: ResultShareInput) {
  const fonts = await loadShareFonts();
  return (
    await render(
      <ResultShareCard data={readResultShareData(result)} fonts={fonts} />,
    )
  ).container;
}

function textOnCard(tree: Awaited<ReturnType<typeof draw>>) {
  return tree
    .queryAll(({ type }) => type === "skText")
    .map(({ props }) => props.text);
}

test.each([
  ["win", "A", winFixture, true, "Guul!", "Tartan"],
  ["loss", "B", winFixture, false, "Khasaaray", "Saaxiibtinimo"],
  ["draw", "B", drawFixture, true, "Barbaro", "Tartan"],
] as const)(
  "draws the sharer's %s and the confirmed mode, with only their own identity",
  async (outcome, seat, state, rated, label, mode) => {
    const opponent = {
      name: "private-name",
      username: "other_handle",
      avatar: "private-avatar",
    };
    const result = {
      ...input,
      outcome,
      seat,
      state: { ...state, opponent },
      rated,
      opponent,
      equipped: { ...input.equipped, opponent },
    };
    expect(textOnCard(await draw(result))).toEqual([
      "Shaxda",
      mode,
      "L",
      label,
      "@loox_7",
      "Ila ciyaar",
      "shaxda.app/u/loox_7",
    ]);
    const data = readResultShareData(result);
    expect(data).not.toHaveProperty("state");
    for (const value of Object.values(opponent))
      expect(JSON.stringify(data)).not.toContain(value);
  },
);

test.each([
  ["A", "win", ["O1", "O2", "O3"], ["O4", "O5"]],
  ["B", "loss", ["O5", "O6", "O7"], ["O8", "O1"]],
] as const)(
  "places both colours and the final jare from seat %s's perspective",
  async (seat, outcome, dark, light) => {
    const tree = await draw({
      ...input,
      seat,
      outcome,
      equipped: BASE_EQUIPPED,
    });
    for (const [radius, points] of [
      [2.4, dark],
      [0.85, light],
    ] as const) {
      const marks = tree.queryAll(
        ({ type, props }) => type === "skCircle" && props.r === radius,
      );
      expect(marks).toHaveLength(points.length);
      for (const [i, point] of points.entries()) {
        expect(marks[i].props.cx).toBeCloseTo(POINT_COORDS[point].x);
        expect(marks[i].props.cy).toBeCloseTo(POINT_COORDS[point].y);
      }
    }
    const lines = tree.queryAll(
      ({ type, props }) => type === "skLine" && props.color === "#F0C06A",
    );
    expect(lines).toHaveLength(1);
    expect(lines[0].props.p1.x).toBeCloseTo(POINT_COORDS[dark[0]].x);
    expect(lines[0].props.p1.y).toBeCloseTo(POINT_COORDS[dark[0]].y);
    expect(lines[0].props.p2.x).toBeCloseTo(POINT_COORDS[dark[2]].x);
    expect(lines[0].props.p2.y).toBeCloseTo(POINT_COORDS[dark[2]].y);
  },
);

test.each(["alwaax", "future_board"])(
  "uses the equipped Luul stones on %s, with Asal as the board fallback",
  async (board) => {
    const tree = await draw({ ...input, equipped: { board, stones: "luul" } });
    if (board === "alwaax") {
      expect(
        tree.queryAll(
          ({ type, props }) =>
            type === "skCircle" && props.color === alwaaxColors.socket,
        ),
      ).toHaveLength(24);
    } else {
      expect(
        tree.queryAll(
          ({ type, props }) =>
            type === "skRoundedRect" && props.color === asalColors.frameOuter,
        ),
      ).toHaveLength(1);
    }
    expect(
      tree.queryAll(
        ({ type, props }) => type === "skCircle" && props.color === "#DCEBFF",
      ),
    ).toHaveLength(3);
    expect(
      tree.queryAll(
        ({ type, props }) => type === "skCircle" && props.color === "#0A1F3D",
      ),
    ).toHaveLength(2);
  },
);

test("a guest shares the site link and no handle, initial or unconfirmed mode", async () => {
  const guest = {
    ...input,
    username: null,
    equipped: BASE_EQUIPPED,
    rated: null,
    displayName: "private-guest",
  };
  expect(textOnCard(await draw(guest))).toEqual([
    "Shaxda",
    "Guul!",
    "Ila ciyaar",
    "shaxda.app",
  ]);
});

test("a display name cannot be used as a public handle, even with an unknown skin", async () => {
  jest.mocked(drawAsImage).mockClear();
  await expect(
    renderResultSharePng({
      ...input,
      username: "private display name",
      equipped: { board: "future_board", stones: "luul" },
    }),
  ).rejects.toThrow();
  expect(drawAsImage).not.toHaveBeenCalled();
});

test("the longest public username fits above the full invitation and link", async () => {
  const username = "w".repeat(20);
  const tree = await draw({ ...input, username });
  const texts = tree.queryAll(({ type }) => type === "skText");
  const box = (value: string) => {
    const { props } = texts.find(({ props }) => props.text === value)!;
    return {
      left: props.x,
      right: props.x + props.font.measureText(value).width,
      baseline: props.y,
    };
  };
  const link = box("shaxda.app/u/" + username);
  const invite = box("Ila ciyaar");
  expect(box("@" + username).right).toBeLessThanOrEqual(996);
  expect(box("@" + username).baseline + 56).toBeLessThan(invite.baseline);
  expect(invite.baseline).toBe(link.baseline);
  expect(invite.right + 40).toBeLessThanOrEqual(link.left + 1);
  expect(link.right).toBeCloseTo(996);
});

test("records only the projection at 1080 × 1350 and returns the base64 PNG", async () => {
  const image = {
    encodeToBase64: jest.fn(() => "encoded"),
    dispose: jest.fn(),
  };
  (drawAsImage as jest.Mock).mockResolvedValueOnce(image);
  const result = { ...input, opponentUsername: "other_handle" };
  await expect(renderResultSharePng(result)).resolves.toBe("encoded");
  expect(drawAsImage).toHaveBeenCalledWith(
    expect.objectContaining({
      type: ResultShareCard,
      props: expect.objectContaining({
        data: {
          pieces: { A: ["O1", "O2", "O3"], B: ["O4", "O5"] },
          jareLines: [["O1", "O2", "O3"]],
          seat: "A",
          outcome: "win",
          username: "loox_7",
          equipped: input.equipped,
          rated: true,
        },
      }),
    }),
    { width: 1080, height: 1350 },
  );
  expect(image.encodeToBase64).toHaveBeenCalledWith(ImageFormat.PNG);
  expect(image.dispose).toHaveBeenCalledTimes(1);
});
