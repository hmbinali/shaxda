import { skiaHosts } from "@/board/testing/skiaHosts";

export const shareSkia = {
  ...skiaHosts,
  Box: "skBox",
  BoxShadow: "skBoxShadow",
  Text: "skText",
  Glyphs: "skGlyphs",
  LinearGradient: "skLinearGradient",
  loadData: jest.fn(async (asset, factory) => factory(asset)),
  Skia: {
    ...skiaHosts.Skia,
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
};
