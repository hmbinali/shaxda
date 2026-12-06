import { InstrumentSans_400Regular } from "@expo-google-fonts/instrument-sans/400Regular";
import { InstrumentSans_500Medium } from "@expo-google-fonts/instrument-sans/500Medium";
import { InstrumentSans_600SemiBold } from "@expo-google-fonts/instrument-sans/600SemiBold";
import { InstrumentSans_700Bold } from "@expo-google-fonts/instrument-sans/700Bold";
import { YoungSerif_400Regular } from "@expo-google-fonts/young-serif/400Regular";
import { useFonts } from "expo-font";
import { fontFamilies } from "./typography";

const families = [
  {
    fontFamily: fontFamilies.display,
    fontDefinitions: [{ path: YoungSerif_400Regular, weight: 400 }],
  },
  {
    fontFamily: fontFamilies.body,
    fontDefinitions: [
      { path: InstrumentSans_400Regular, weight: 400 },
      { path: InstrumentSans_500Medium, weight: 500 },
      { path: InstrumentSans_600SemiBold, weight: 600 },
      { path: InstrumentSans_700Bold, weight: 700 },
    ],
  },
];

export function useShaxdaFonts() {
  return useFonts(families);
}
