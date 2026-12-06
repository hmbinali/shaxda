export const fontFamilies = {
  display: "Young Serif",
  body: "Instrument Sans",
} as const;

// React Native lineHeight is an absolute size. Values below convert the
// artboards' unitless CSS line heights to logical pixels.
export const typography = {
  display: {
    // Kit-A wordmark, 52 × 1.
    fontFamily: fontFamilies.display,
    fontWeight: "400",
    fontSize: 52,
    lineHeight: 52,
  },
  title: {
    // Result headline, 36 × 1.1.
    fontFamily: fontFamilies.display,
    fontWeight: "400",
    fontSize: 36,
    lineHeight: 39.6,
  },
  heading: {
    // Play and Me page headings, 28 × 1.1.
    fontFamily: fontFamilies.display,
    fontWeight: "400",
    fontSize: 28,
    lineHeight: 30.8,
  },
  body: {
    // Kit-A type sample, 15 × 1.5.
    fontFamily: fontFamilies.body,
    fontWeight: "400",
    fontSize: 15,
    lineHeight: 22.5,
  },
  label: {
    // Game match badge, 13 × 1.3.
    fontFamily: fontFamilies.body,
    fontWeight: "700",
    fontSize: 13,
    lineHeight: 16.9,
  },
  caption: {
    // Kit-A small-icon caption, 13 × 1.35.
    fontFamily: fontFamilies.body,
    fontWeight: "400",
    fontSize: 13,
    lineHeight: 17.55,
  },
} as const;
