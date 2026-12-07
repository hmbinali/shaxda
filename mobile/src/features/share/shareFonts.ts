import { InstrumentSans_600SemiBold } from "@expo-google-fonts/instrument-sans/600SemiBold";
import { InstrumentSans_700Bold } from "@expo-google-fonts/instrument-sans/700Bold";
import { YoungSerif_400Regular } from "@expo-google-fonts/young-serif/400Regular";
import { loadData, Skia } from "@shopify/react-native-skia";
import type { SkTypeface } from "@shopify/react-native-skia";

export type ShareFonts = {
  display: SkTypeface;
  bold: SkTypeface;
  label: SkTypeface;
};

async function loadFace(asset: number) {
  const face = await loadData(asset, (data) =>
    Skia.Typeface.MakeFreeTypeFaceFromData(data),
  );
  if (!face) throw new Error("Could not load the bundled share card typeface");
  return face;
}

// Load before recording: an offscreen snapshot cannot wait for font hooks.
let fonts: Promise<ShareFonts> | undefined;
export function loadShareFonts(): Promise<ShareFonts> {
  if (fonts) return fonts;
  fonts = Promise.all([
    loadFace(YoungSerif_400Regular),
    loadFace(InstrumentSans_700Bold),
    loadFace(InstrumentSans_600SemiBold),
  ])
    .then(([display, bold, label]) => ({ display, bold, label }))
    .catch((error) => {
      fonts = undefined;
      throw error;
    });
  return fonts;
}
