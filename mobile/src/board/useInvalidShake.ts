import { useEffect, useRef, useState } from "react";
import { Animated } from "react-native";

export function useInvalidShake(nonce: number, reduced: boolean) {
  const [offset] = useState(() => new Animated.Value(0));
  const seen = useRef(nonce);
  useEffect(() => {
    offset.setValue(0);
    if (seen.current === nonce) return;
    seen.current = nonce;
    if (reduced) return;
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
  }, [nonce, reduced, offset]);
  return offset;
}
