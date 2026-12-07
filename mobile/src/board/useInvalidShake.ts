import { useEffect, useRef, useState } from "react";
import { Animated } from "react-native";

export function useInvalidShake(nonce: number, reduced: boolean) {
  const [offset] = useState(() => new Animated.Value(0));
  const [warningOpacity] = useState(() => new Animated.Value(0));
  const seen = useRef(nonce);
  useEffect(() => {
    offset.setValue(0);
    warningOpacity.setValue(0);
    if (seen.current === nonce) return;
    seen.current = nonce;
    if (reduced) {
      warningOpacity.setValue(1);
      const timer = setTimeout(() => warningOpacity.setValue(0), 600);
      return () => clearTimeout(timer);
    }
    const shake = Animated.sequence(
      [-3, 3, 0].map((toValue) =>
        Animated.timing(offset, {
          toValue,
          duration: 42,
          useNativeDriver: true,
        }),
      ),
    );
    shake.start();
    return () => shake.stop();
  }, [nonce, reduced, offset, warningOpacity]);
  return { offset, warningOpacity };
}
