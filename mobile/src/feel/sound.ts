/**
 * react-native-audio-api 1.0 supports SDK 58's RN 0.88. Its native
 * AudioContext can schedule a buffer source through a gain node, the same
 * low-latency playback path the web game uses for its six cached WAV cues.
 * expo-audio also preloads clips, but Expo Doctor requires expo-asset as
 * another direct dependency. The buffer-source API fits the M0 package limit.
 * https://docs.swmansion.com/react-native-audio-api/docs/other/compatibility/
 * https://docs.swmansion.com/react-native-audio-api/docs/core/audio-context/
 * https://docs.expo.dev/versions/v58.0.0/sdk/audio/
 */
import type { SoundEvent } from "./soundEvents";

let enabled = true;
let lastEvent: SoundEvent | undefined;

export function setSoundEnabled(value: boolean): void {
  enabled = value;
}

export function playSound(event: SoundEvent): void {
  if (enabled) lastEvent = event;
}

// L1 replaces this in-memory recorder with playback. Keep it off the feel API.
export function getLastSoundEvent(): SoundEvent | undefined {
  return lastEvent;
}
