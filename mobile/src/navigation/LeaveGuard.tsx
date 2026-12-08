// The context below says whether this component sits inside a navigator
// screen. Screen tests render a game without one, and the hook would throw.
import { ScreenRemovalPreventionSetterContext } from "expo-router/build/global-state/removalPrevention";
import { usePreventRemove } from "expo-router";
import { messages } from "@shaxda/i18n";
import { use, useState, type RefObject } from "react";
import { Alert } from "react-native";

const copy = messages.so.localGame;

/**
 * Asks before the back button, a back swipe or a navigation call leaves a
 * game that would be lost. `allow` is set by code that has already asked,
 * or that must leave without a question.
 */
export function LeaveGuard(props: {
  active: boolean;
  prompt: string;
  allow?: RefObject<boolean>;
}) {
  const inScreen = use(ScreenRemovalPreventionSetterContext) !== undefined;
  return inScreen ? <Guard {...props} /> : null;
}

function Guard({
  active,
  prompt,
  allow,
}: {
  active: boolean;
  prompt: string;
  allow?: RefObject<boolean>;
}) {
  const [confirmed, setConfirmed] = useState(false);
  usePreventRemove(active && !confirmed, ({ repeat }) => {
    const leave = () => {
      setConfirmed(true);
      repeat();
    };
    if (allow?.current) return leave();
    confirmLeave(prompt, leave);
  });
  return null;
}

/** The same question for a leave button on the page. */
export function confirmLeave(prompt: string, onLeave: () => void) {
  Alert.alert(prompt, undefined, [
    { text: copy.tabletop.cancel, style: "cancel" },
    { text: copy.controls.exitGame, style: "destructive", onPress: onLeave },
  ]);
}
