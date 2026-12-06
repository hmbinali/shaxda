import * as Haptics from "expo-haptics";

const settings = { enabled: true };

const effects = {
  select: () => Haptics.selectionAsync(),
  place: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium),
  move: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium),
  jare: () =>
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
  capture: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid),
  invalid: () =>
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning),
  win: () =>
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
  loss: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error),
};

export type HapticEvent = keyof typeof effects;

export function setHapticsEnabled(enabled: boolean): void {
  settings.enabled = enabled;
}

export async function haptic(event: HapticEvent): Promise<void> {
  if (!settings.enabled) return;

  try {
    await effects[event]();
  } catch {
    // Missing hardware or a native failure must let the game continue.
  }
}
