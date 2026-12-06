// Padding, margins and gaps in Kit-A, Play, Game, Result and Me.
export const spacing = {
  0: 0,
  2: 2,
  3: 3,
  4: 4,
  5: 5,
  6: 6,
  8: 8,
  10: 10,
  12: 12,
  14: 14,
  16: 16,
  18: 18,
  20: 20,
  24: 24,
  26: 26,
  28: 28,
  30: 30,
  36: 36,
  40: 40,
  48: 48,
} as const;

export const radii = {
  progress: 4,
  swatch: 10, // Kit-A
  resultIcon: 12, // Me
  modeIcon: 15, // Play
  tabIndicator: 16,
  card: 20,
  secondaryButton: 25, // Result
  primaryButton: 27, // Play and Result
  hero: 28,
  pill: 999,
  circle: "50%",
} as const;

export const sizes = {
  progressHeight: 8,
  iconButton: 44, // Game and Me
  avatar: 44, // Play and Game
  profileAvatar: 72, // Me
  primaryButtonMinHeight: 54, // Play and Result
  secondaryButtonMinHeight: 50, // Result
  modeRowMinHeight: 68, // Play
  tabMinHeight: 60, // Play and Me
} as const;
