import { colors, palette } from "./colors";
import { radii, sizes, spacing } from "./layout";
import { fontFamilies, typography } from "./typography";

export { useShaxdaFonts } from "./fonts";

export const theme = {
  palette,
  colors,
  fontFamilies,
  typography,
  spacing,
  radii,
  sizes,
} as const;
