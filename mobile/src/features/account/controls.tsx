import { useRef, useState, type ReactNode } from "react";
import { BottomInset } from "@/features/BottomInset";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { formatSomaliDate, messages, siteContent } from "@shaxda/i18n";
import { AccountError } from "@/auth/session";
import { theme } from "@/theme";

export const copy = siteContent.so;
export const identityCopy = messages.so.onlineGame.identity;
/** "8 Diseembar 2026", by the phone's own clock. */
export function accountDate(value: number) {
  return formatSomaliDate(value, { timeZone: "local" });
}
/** A moment the owner waits for also needs the hour: "7 Jannaayo 2027, 14:29". */
export function accountDateTime(value: number) {
  return formatSomaliDate(value, { time: true, timeZone: "local" });
}
function errorText(error: unknown) {
  const code = error instanceof AccountError ? error.code : "";
  if (Object.hasOwn(copy.accountDelete.errors, code))
    return copy.accountDelete.errors[
      code as keyof typeof copy.accountDelete.errors
    ];
  if (code === "cooldown") return copy.pages.account.nextChangeLabel;
  if (Object.hasOwn(copy.accountErrors, code))
    return copy.accountErrors[code as keyof typeof copy.accountErrors];
  if (code === "sign-in" || code === "INVALID_TOKEN")
    return copy.pages.login.failure;
  return identityCopy.unavailable;
}
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<{ code?: string; text: string }>();
  const locked = useRef(false);
  const editedSinceSubmit = useRef(false);
  function clearError() {
    editedSinceSubmit.current = true;
    setFailure(undefined);
  }
  async function run(task: () => Promise<unknown>) {
    if (locked.current) return;
    locked.current = true;
    editedSinceSubmit.current = false;
    setBusy(true);
    setFailure(undefined);
    try {
      await task();
    } catch (e) {
      if (!editedSinceSubmit.current) {
        setFailure({
          code: e instanceof AccountError ? e.code : undefined,
          text: errorText(e),
        });
      }
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }
  return {
    busy,
    error: failure?.text ?? "",
    errorCode: failure?.code,
    clearError,
    run,
  };
}
export function Page({ children }: { children: ReactNode }) {
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      style={styles.page}
      contentContainerStyle={styles.content}
    >
      {children}
      <BottomInset />
    </ScrollView>
  );
}
export function Label({
  children,
  testID,
}: {
  children: ReactNode;
  testID?: string;
}) {
  return (
    <Text testID={testID} style={styles.label}>
      {children}
    </Text>
  );
}
// Display type is already large. Past this scale a heading fills the screen
// and the avatar letter leaves its circle; body text still scales freely.
export const displayScaleCap = 1.3;
export function Heading({ children }: { children: ReactNode }) {
  return (
    <Text
      accessibilityRole="header"
      maxFontSizeMultiplier={displayScaleCap}
      style={styles.heading}
    >
      {children}
    </Text>
  );
}
export function Notice({ text }: { text: string }) {
  return text ? (
    <Text accessibilityRole="alert" style={styles.error}>
      {text}
    </Text>
  ) : null;
}
export function Busy() {
  return <ActivityIndicator color={theme.colors.text} />;
}
export function Button({
  label,
  testID,
  onPress,
  disabled = false,
  checked,
  role = "button",
}: {
  label: string;
  testID?: string;
  onPress: () => void;
  disabled?: boolean;
  checked?: boolean;
  role?: "button" | "radio" | "checkbox";
}) {
  return (
    <Pressable
      testID={testID}
      accessibilityLabel={label}
      accessibilityRole={role}
      accessibilityState={{ disabled, checked }}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.button,
        checked && styles.selected,
        disabled && styles.disabled,
      ]}
    >
      <Text style={styles.buttonText}>
        {checked === true ? "✓ " : ""}
        {label}
      </Text>
    </Pressable>
  );
}
export function Field({
  label,
  testID,
  value,
  onChange,
}: {
  label: string;
  testID?: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <View>
      <Label>{label}</Label>
      <TextInput
        testID={testID}
        accessibilityLabel={label}
        autoCapitalize="none"
        autoCorrect={false}
        value={value}
        onChangeText={onChange}
        style={styles.input}
      />
    </View>
  );
}
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: theme.colors.background },
  content: {
    padding: 24,
    gap: 14,
    width: "100%",
    maxWidth: 560,
    alignSelf: "center",
  },
  heading: { ...theme.typography.heading, color: theme.colors.text },
  label: { ...theme.typography.body, color: theme.colors.text },
  error: { ...theme.typography.body, color: theme.colors.danger },
  button: {
    borderWidth: 1,
    borderColor: theme.colors.textMuted,
    borderRadius: theme.radii.secondaryButton,
    backgroundColor: theme.colors.surface,
    minHeight: theme.sizes.secondaryButtonMinHeight,
    justifyContent: "center",
    paddingHorizontal: 18,
  },
  selected: { backgroundColor: theme.palette.maple },
  disabled: { opacity: 0.5 },
  buttonText: {
    ...theme.typography.label,
    color: theme.colors.text,
    textAlign: "center",
  },
  input: {
    ...theme.typography.body,
    color: theme.colors.text,
    borderWidth: 1,
    borderColor: theme.colors.textMuted,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radii.swatch,
    padding: 12,
  },
});
