import { learnOnboarding } from "@shaxda/i18n/learn-onboarding";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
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
export default function TutorialOffer() {
  const router = useRouter();
  const [offer, setOffer] = useState<"start" | "resume" | null>(null);
  useFocusEffect(
    useCallback(() => {
      let active = true;
      void Promise.all([shouldOfferTutorial(), guideProgress()]).then(
        ([show, progress]) => {
          if (!active) return;
          setOffer(!show ? null : progress.started ? "resume" : "start");
        },
      );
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
