import { haptic, setHapticsEnabled } from "./haptics";
import { playSound, setSoundEnabled } from "./sound";

export { haptic, setHapticsEnabled, playSound, setSoundEnabled };
export type { HapticEvent } from "./haptics";
export { soundEvents, type SoundEvent } from "./soundEvents";

export const feel = {
  haptic,
  setHapticsEnabled,
  playSound,
  setSoundEnabled,
} as const;
export { classifyActionFeedback } from "./classifyActionFeedback";
export { useFeelPreferences } from "./preferences";
export { PlayerTurnRing } from "./PlayerTurnRing";
