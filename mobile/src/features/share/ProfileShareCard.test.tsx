import { drawAsImage, ImageFormat } from "@shopify/react-native-skia";
import { responseFixtures } from "@shaxda/shared/api";
import { render } from "@testing-library/react-native";
import { alwaaxColors } from "@/board/skins/alwaax";
import { asalColors } from "@/board/skins/asal";
import { ProfileShareCard, renderProfileSharePng } from "./ProfileShareCard";
import { readProfileShareData } from "./profileShare";
import { loadShareFonts } from "./shareFonts";

jest.mock("@shopify/react-native-skia", () => ({
  ...jest.requireActual("@/board/testing/skiaHosts").skiaHosts,
  Box: "skBox",
  BoxShadow: "skBoxShadow",
  Text: "skText",
  Glyphs: "skGlyphs",
  LinearGradient: "skLinearGradient",
  loadData: jest.fn(async (asset, factory) => factory(asset)),
  Skia: {
    ...jest.requireActual("@/board/testing/skiaHosts").skiaHosts.Skia,
    Typeface: { MakeFreeTypeFaceFromData: jest.fn(() => ({})) },
    Font: (_face: unknown, size: number) => ({
      measureText: (text: string) => ({ width: (size * text.length) / 2 }),
      getGlyphIDs: (text: string) =>
        Array.from(text, (char) => char.charCodeAt(0)),
      getGlyphWidths: (ids: number[]) => ids.map(() => size / 2),
      setSize: (next: number) => {
        size = next;
      },
    }),
  },
  drawAsImage: jest.fn(),
  ImageFormat: { PNG: 4 },
}));

const fixture = {
  ...responseFixtures.profile,
  profile: {
    ...responseFixtures.profile.profile,
    username: "loox_7",
    email: responseFixtures.me.settings.email,
    userId: "private-id",
  },
  firstName: "private-first",
  equipped: { board: "alwaax", stones: "qori" },
  record: { ...responseFixtures.profile.record, rank: 48, wins: 13 },
};

async function draw(payload: unknown) {
  const fonts = await loadShareFonts();
  return (
    await render(
      <ProfileShareCard fonts={fonts} data={readProfileShareData(payload)} />,
    )
  ).container;
}
function cardText(tree: Awaited<ReturnType<typeof draw>>) {
  return tree
    .queryAll((node) => node.type === "skText" || node.type === "skGlyphs")
    .map(
      ({ props }) =>
        props.text ??
        String.fromCharCode(
          ...props.glyphs.map(({ id }: { id: number }) => id),
        ),
    );
}

test("draws only the public fields and Share-Me captions, using the equipped surface", async () => {
  const tree = await draw(fixture);
  expect(cardText(tree)).toEqual([
    "Shaxda",
    "CIYAARYAHAN SHAXDA",
    "L",
    "@loox_7",
    "Tartame",
    "4",
    "DARAJO",
    "#48",
    "KAALIN GUUD",
    "13",
    "GUUL",
    "Ila ciyaar",
    "shaxda.app/u/loox_7",
  ]);
  expect(
    tree.queryAll(
      (node) =>
        node.type === "skCircle" && node.props.color === alwaaxColors.socket,
    ),
  ).toHaveLength(24);
  expect(readProfileShareData(fixture)).toEqual({
    username: "loox_7",
    level: 4,
    title: "tartame",
    rank: 48,
    wins: 13,
    equipped: fixture.equipped,
  });
});

// Every catalog board is drawn now, so only an id from a newer catalog
// falls back.
test.each(["future_board"])(
  "draws Asal when the board is %s",
  async (board) => {
    const tree = await draw({
      ...fixture,
      equipped: { ...fixture.equipped, board },
    });
    expect(
      tree.queryAll(
        (node) =>
          node.type === "skRoundedRect" &&
          node.props.color === asalColors.frameOuter,
      ),
    ).toHaveLength(1);
  },
);

test("a cached profile without progression or a rated record invents no rank or title", async () => {
  const tree = await draw({
    ...fixture,
    level: undefined,
    title: undefined,
    dhibco: undefined,
    equipped: undefined,
    record: { kind: "notRated" },
  });
  expect(cardText(tree)).toEqual([
    "Shaxda",
    "CIYAARYAHAN SHAXDA",
    "L",
    "@loox_7",
    "—",
    "DARAJO",
    "—",
    "KAALIN GUUD",
    "0",
    "GUUL",
    "Ila ciyaar",
    "shaxda.app/u/loox_7",
  ]);
});

test("an unknown skin cannot bypass the public username schema", async () => {
  await expect(
    renderProfileSharePng({
      ...fixture,
      equipped: { ...fixture.equipped, board: "future_board" },
      profile: { ...fixture.profile, username: fixture.profile.email },
    }),
  ).rejects.toThrow();
  expect(drawAsImage).not.toHaveBeenCalled();
});

test("snapshots the card at 1080 × 1350 and encodes the snapshot as PNG", async () => {
  const image = {
    encodeToBase64: jest.fn(() => "encoded"),
    dispose: jest.fn(),
  };
  (drawAsImage as jest.Mock).mockResolvedValueOnce(image);
  await expect(renderProfileSharePng(fixture)).resolves.toBe("encoded");
  expect(drawAsImage).toHaveBeenCalledWith(
    expect.objectContaining({
      type: ProfileShareCard,
      props: expect.objectContaining({ data: readProfileShareData(fixture) }),
    }),
    { width: 1080, height: 1350 },
  );
  expect(image.encodeToBase64).toHaveBeenCalledWith(ImageFormat.PNG);
  expect(image.dispose).toHaveBeenCalledTimes(1);
});

test("releases the native snapshot when PNG encoding fails", async () => {
  const image = { encodeToBase64: jest.fn(() => null), dispose: jest.fn() };
  (drawAsImage as jest.Mock).mockResolvedValueOnce(image);
  await expect(renderProfileSharePng(fixture)).rejects.toThrow("encode");
  expect(image.dispose).toHaveBeenCalledTimes(1);
});
