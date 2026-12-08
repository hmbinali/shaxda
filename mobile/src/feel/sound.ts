import type { AudioBuffer, AudioContext } from "react-native-audio-api";
import {
  feedbackEnabled,
  loadFeelPreferences,
  setPreference,
} from "./preferences";
import { soundEvents, type SoundEvent } from "./soundEvents";

/* eslint-disable @typescript-eslint/no-require-imports -- Metro bundles audio assets through require(). */
const assets = {
  place: require("../../assets/sounds/place.wav"),
  move: require("../../assets/sounds/move.wav"),
  capture: require("../../assets/sounds/capture.wav"),
  jare: require("../../assets/sounds/jare.wav"),
  invalid: require("../../assets/sounds/invalid.wav"),
  win: require("../../assets/sounds/win.wav"),
} satisfies Record<(typeof soundEvents)[number], number>;
/* eslint-enable @typescript-eslint/no-require-imports */

let context: AudioContext | undefined;
const buffers = new Map<SoundEvent, AudioBuffer>();
let loading: Promise<void> | undefined;
let lastEvent: SoundEvent | undefined;

export function preloadSounds(): Promise<void> {
  if (buffers.size === soundEvents.length && context?.state !== "suspended")
    return Promise.resolve();
  return (loading ??= (async () => {
    const audio =
      // eslint-disable-next-line @typescript-eslint/no-require-imports -- Load the native audio runtime only when warming cues.
      require("react-native-audio-api") as typeof import("react-native-audio-api");
    if (!context) {
      // The engine starts at board mount, before any cue. Board game cues play
      // over the player's own music and follow the silent switch, instead of
      // the library's default Playback session, which stops that music.
      // Android plays alongside other audio already: no audio focus is requested.
      audio.AudioManager.setSystemOptions({
        ios: { category: "ambient", options: ["mixWithOthers"] },
      });
    }
    const ctx = (context ??= new audio.AudioContext({
      latencyHint: "interactive",
    }));
    await Promise.allSettled(
      soundEvents.map(async (cue) => {
        if (!buffers.has(cue))
          buffers.set(cue, await ctx.decodeAudioData(assets[cue]));
      }),
    );
    // A new context is suspended, and its first start() brings up the native
    // engine. Until that finishes, the next source in the same move (the jare
    // cue right after the move cue) blocks the JS thread for several hundred
    // milliseconds. Starting the engine here keeps that out of the first jare.
    await loadFeelPreferences();
    if (ctx.state === "suspended" && feedbackEnabled("sound"))
      await ctx.resume();
  })()
    .catch(() => {
      // Native audio can be unavailable. Gameplay stays synchronous.
    })
    .finally(() => {
      loading = undefined;
    }));
}

export function setSoundEnabled(enabled: boolean): void {
  setPreference("sound", enabled);
  if (enabled) void preloadSounds();
}

export function playSound(event: SoundEvent): void {
  if (!feedbackEnabled("sound")) return;
  lastEvent = event;
  const ctx = context;
  const buffer = buffers.get(
    event === "draw" || event === "loss" ? "move" : event,
  );
  if (!ctx || !buffer) {
    // Warm the next event. Never play this one late after a scrub or mute.
    void preloadSounds();
    return;
  }

  function strike(
    context: AudioContext,
    buffer: AudioBuffer,
    when: number,
    rate: number,
  ) {
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    source.connect(context.destination);
    source.onended = () => {
      source.onended = null;
      source.disconnect();
    };
    source.start(when);
  }
  try {
    if (event === "draw") {
      const now = ctx.currentTime;
      strike(ctx, buffer, now, 0.85);
      strike(ctx, buffer, now + 0.14, 0.68);
    } else if (event === "loss") {
      // Three falling knocks, lower and slower than a draw.
      const now = ctx.currentTime;
      strike(ctx, buffer, now, 0.75);
      strike(ctx, buffer, now + 0.18, 0.6);
      strike(ctx, buffer, now + 0.36, 0.47);
    } else {
      strike(ctx, buffer, 0, 1);
    }
  } catch {
    // Device or route changes must not interrupt a move.
  }
}

export function getLastSoundEvent(): SoundEvent | undefined {
  return lastEvent;
}
