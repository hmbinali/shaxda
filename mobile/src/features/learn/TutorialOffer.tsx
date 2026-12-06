import { learnContentSo, messages, siteContent } from "@shaxda/i18n";
import { useRouter } from "expo-router";
import { useState, useEffect } from "react";
import { Text, View } from "react-native";
import { LessonButton, styles } from "./learnUi";
import { dismissTutorialOffer, shouldOfferTutorial } from "./progress";

// Mount on the home screen. Settings can always open /learn/hage directly.
export default function TutorialOffer() {
  const router = useRouter();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    let active = true;
    void shouldOfferTutorial().then((offer) => {
      if (active) setVisible(offer);
    });
    return () => {
      active = false;
    };
  }, []);
  function close() {
    setVisible(false);
    void dismissTutorialOffer();
  }
  if (!visible) return null;
  return (
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.heading}>
        {learnContentSo.title}
      </Text>
      <LessonButton
        title={siteContent.so.nav.learn}
        onPress={() => {
          close();
          router.push("/learn/hage");
        }}
      />
      <LessonButton title={messages.so.pwa.install.dismiss} onPress={close} />
    </View>
  );
}
