import * as Apple from "expo-apple-authentication";
import { Platform, StyleSheet } from "react-native";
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
  const login = copy.pages.login;
  const google = () => void run(() => signInWithGoogle(reauthenticate));
  const apple = () => void run(() => signInWithApple(reauthenticate));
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
      <Notice text={error} />
    </>
  );
}

const styles = StyleSheet.create({
  apple: { width: "100%", height: theme.sizes.secondaryButtonMinHeight },
  busy: { opacity: 0.5 },
});
