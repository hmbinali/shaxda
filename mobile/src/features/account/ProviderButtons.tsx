import { useState } from "react";
import * as Apple from "expo-apple-authentication";
import {
  ActivityIndicator,
  Platform,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { signInWithApple, signInWithGoogle } from "@/auth/providers";
import { maestroAccount } from "@/auth/session";
import { theme } from "@/theme";
import { Button, Notice, copy, useAction } from "./controls";

export function ProviderButtons({
  reauthenticate = false,
}: {
  reauthenticate?: boolean;
}) {
  const { busy, error, run } = useAction();
  const [provider, setProvider] = useState<"google" | "apple">("google");
  const login = copy.pages.login;
  const google = () => {
    setProvider("google");
    void run(() => signInWithGoogle(reauthenticate));
  };
  const apple = () => {
    setProvider("apple");
    void run(() => signInWithApple(reauthenticate));
  };
  const progress = provider === "apple" ? login.appleLoading : login.loading;
  return (
    <>
      <Button
        testID={maestroAccount ? "login-google-fixture" : "login-google"}
        label={login.google}
        disabled={busy}
        onPress={google}
      />
      {Platform.OS === "ios" ? (
        // Apple's system button (HIG). It draws its own localized title, so
        // VoiceOver reads the Somali label instead. Same height, width and
        // corner radius as the Google button for equal prominence.
        <Apple.AppleAuthenticationButton
          testID="login-apple"
          accessible
          accessibilityRole="button"
          accessibilityLabel={login.apple}
          accessibilityState={{ disabled: busy }}
          pointerEvents={busy ? "none" : "auto"}
          buttonType={Apple.AppleAuthenticationButtonType.CONTINUE}
          buttonStyle={Apple.AppleAuthenticationButtonStyle.WHITE_OUTLINE}
          cornerRadius={theme.radii.secondaryButton}
          style={[styles.apple, busy && styles.busy]}
          onPress={() => {
            if (!busy) apple();
          }}
        />
      ) : (
        <Button
          testID="login-apple"
          label={login.apple}
          disabled={busy}
          onPress={apple}
        />
      )}
      {busy && (
        // Dimmed buttons alone do not say that the sign-in is still running.
        <View
          testID="login-progress"
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel={progress}
          accessibilityLiveRegion="polite"
          style={styles.progress}
        >
          <ActivityIndicator testID="login-spinner" color={theme.colors.text} />
          <Text style={styles.progressText}>{progress}</Text>
        </View>
      )}
      <Notice text={error} />
    </>
  );
}

const styles = StyleSheet.create({
  apple: { width: "100%", height: theme.sizes.secondaryButtonMinHeight },
  busy: { opacity: 0.5 },
  progress: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: theme.spacing[10],
  },
  progressText: { ...theme.typography.body, color: theme.colors.text },
});
