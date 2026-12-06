// The web presentation helpers have two type-only SvelteKit aliases. Remove
// these mappings when the integrator moves the helpers to the shared package.
declare module "$lib/audio/sound" {
  export type SoundCue = import("@/feel").SoundEvent;
}
declare module "$lib/game/status" {
  export type GameStatus =
    import("../../../../web/src/lib/game/status").GameStatus;
}
