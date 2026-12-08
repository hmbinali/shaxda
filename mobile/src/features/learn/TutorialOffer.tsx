import { learnOnboarding } from "@shaxda/i18n/learn-onboarding";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Text, View } from "react-native";
import { LessonButton, styles } from "./learnUi";
import {
  dismissTutorialOffer,
  guideProgress,
  shouldOfferTutorial,
} from "./progress";

const copy = learnOnboarding.offer;

/**
 * The home-screen card for a new player. It stays, as "continue", until the
 * guide is finished or the player says they know the game.
 */
export default function TutorialOffer({
  onShownChange,
}: {
  /** Tells the home screen whether the card is on screen. */
  onShownChange?: (shown: boolean) => void;
} = {}) {
  const router = useRouter();
  const [offer, setOffer] = useState<"start" | "resume" | null>(null);
  const shown = offer !== null;
  useEffect(() => onShownChange?.(shown), [shown, onShownChange]);
  useFocusEffect(
    useCallback(() => {
      let active = true;
      void (async () => {
        // Progress is only read when the card will be shown.
        const started = (await shouldOfferTutorial())
          ? (await guideProgress()).started
          : null;
        if (active)
          setOffer(started === null ? null : started ? "resume" : "start");
      })();
      return () => {
        active = false;
      };
    }, []),
  );
  if (offer === null) return null;
  return (
    <View testID="tutorial-offer" style={styles.card}>
      <Text accessibilityRole="header" style={styles.heading}>
        {copy.title}
      </Text>
      <Text style={styles.body}>{copy.body}</Text>
      <LessonButton
        testID="tutorial-start"
        tone="primary"
        title={offer === "resume" ? copy.resume : copy.start}
        onPress={() => router.push("/learn/hage")}
      />
      <LessonButton
        testID="tutorial-skip"
        title={copy.skip}
        onPress={() => {
          setOffer(null);
          void dismissTutorialOffer();
        }}
      />
    </View>
  );
}
