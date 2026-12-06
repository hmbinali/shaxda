import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";

export function useReducedMotion() {
  const [reduced, setReduced] = useState(true);
  useEffect(() => {
    let acceptInitial = true;
    const listener = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      (value) => {
        acceptInitial = false;
        setReduced(value);
      },
    );
    void AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => {
        if (acceptInitial) setReduced(value);
      })
      .catch(() => {});
    return () => {
      acceptInitial = false;
      listener.remove();
    };
  }, []);
  return reduced;
}
