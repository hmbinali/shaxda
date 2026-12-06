import { renderHook } from "@testing-library/react-native";
import { useFonts } from "expo-font";
import { theme, useShaxdaFonts } from "../src/theme";

jest.mock("expo-font", () => ({ useFonts: jest.fn() }));

test("all palette entries are six-digit hex colors", () => {
  for (const hex of Object.values(theme.palette)) {
    expect(hex).toMatch(/^#[0-9A-F]{6}$/i);
  }
});

test("every semantic color resolves to a palette entry", () => {
  expect(Object.keys(theme.colors).sort()).toEqual([
    "accent",
    "background",
    "danger",
    "legal",
    "pieceDark",
    "pieceLight",
    "selected",
    "surface",
    "text",
    "textMuted",
  ]);
  for (const hex of Object.values(theme.colors)) {
    expect(Object.values(theme.palette)).toContain(hex);
  }
});

test("every type style has a matching face loaded by the hook", async () => {
  const loadFonts = jest.mocked(useFonts).mockReturnValue([true, null]);
  const { result } = await renderHook(useShaxdaFonts);
  expect(result.current).toEqual([true, null]);

  const [families] = loadFonts.mock.calls[0];
  if (!Array.isArray(families))
    throw new Error("Expected weighted font families");
  const faces = Object.fromEntries(
    families.map(({ fontFamily, fontDefinitions }) => [
      fontFamily,
      fontDefinitions.map(({ weight }) => weight),
    ]),
  );
  expect(faces).toEqual({
    "Young Serif": [400],
    "Instrument Sans": [400, 500, 600, 700],
  });
  for (const { fontFamily, fontWeight } of Object.values(theme.typography)) {
    expect(faces[fontFamily]).toContain(Number(fontWeight));
  }
});
