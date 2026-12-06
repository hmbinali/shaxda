export const palette = {
  walnut: "#3B2418",
  board: "#55331F",
  maple: "#EBD3A8",
  honey: "#E9B866",
  clay: "#B5482E",
  paper: "#FBF8F2",
  selected: "#2491F2",
  legal: "#0B9A6B",
  cream: "#F6F1E7",
  creamWarm: "#F8F1E8",
  theme: "#332016",
  ink: "#2A1A12", // Play, Game, Result and Me: primary text on paper.
  umber: "#7A5A46", // Play: secondary text under each play mode.
  white: "#FFFFFF", // Play: mode cards. Game: menu button.
  ebony: "#2E1D16", // Kit-A: middle stop of the Ebony piece gradient.
} as const;

export const colors = {
  background: palette.paper,
  text: palette.ink,
  textMuted: palette.umber,
  surface: palette.white,
  accent: palette.honey, // Play and Result: level progress.
  danger: palette.clay, // Me: losses.
  pieceLight: palette.maple,
  pieceDark: palette.ebony,
  selected: palette.selected,
  legal: palette.legal,
} as const;
