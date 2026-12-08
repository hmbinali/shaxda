// Mirrors the WAV cue vocabulary in web/src/lib/audio/sound.ts.
export const soundEvents = [
  "place",
  "move",
  "jare",
  "capture",
  "invalid",
  "win",
] as const;

// "draw" and "loss" have no WAV of their own: they re-strike the move cue.
export type SoundEvent = (typeof soundEvents)[number] | "draw" | "loss";
