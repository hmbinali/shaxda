// Mirrors the WAV cue vocabulary in web/src/lib/audio/sound.ts.
export const soundEvents = [
  "place",
  "move",
  "jare",
  "capture",
  "invalid",
  "win",
] as const;

export type SoundEvent = (typeof soundEvents)[number] | "draw";
