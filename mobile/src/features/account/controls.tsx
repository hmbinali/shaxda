import { useRef, useState, type ReactNode } from "react";
import { BottomInset } from "@/features/BottomInset";
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type KeyboardTypeOptions,
} from "react-native";
import { formatSomaliDate, messages, siteContent } from "@shaxda/i18n";
import { appAccount } from "@shaxda/i18n/app-account";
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
/** `fit` shrinks a long title onto one line instead of breaking the phrase. */
export function Heading({
  children,
  fit = false,
}: {
  children: ReactNode;
  fit?: boolean;
}) {
  return (
    <Text
      accessibilityRole="header"
      maxFontSizeMultiplier={displayScaleCap}
      numberOfLines={fit ? 1 : undefined}
      adjustsFontSizeToFit={fit}
      minimumFontScale={fit ? 0.6 : undefined}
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
/** `primary` is the filled button: one per page, for the page's main step. */
export function Button({
  label,
  testID,
  onPress,
  disabled = false,
  checked,
  role = "button",
  tone = "outline",
}: {
  label: string;
  testID?: string;
  onPress: () => void;
  disabled?: boolean;
  checked?: boolean;
  role?: "button" | "radio";
  tone?: "outline" | "primary";
}) {
  const primary = tone === "primary";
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
        primary && styles.primary,
        checked && styles.selected,
        disabled && styles.disabled,
      ]}
    >
      <Text style={[styles.buttonText, primary && styles.primaryText]}>
        {checked === true ? "✓ " : ""}
        {label}
      </Text>
    </Pressable>
  );
}
/** A quiet text link for a way out of the page; `danger` draws it in red. */
export function TextLink({
  label,
  testID,
  onPress,
  tone = "plain",
}: {
  label: string;
  testID?: string;
  onPress: () => void;
  tone?: "plain" | "danger";
}) {
  return (
    <Pressable
      testID={testID}
      accessibilityLabel={label}
      accessibilityRole="link"
      onPress={onPress}
      style={styles.link}
    >
      <Text style={[styles.linkText, tone === "danger" && styles.dangerText]}>
        {label}
      </Text>
    </Pressable>
  );
}
/** A consent the owner ticks: a drawn box with the statement beside it. */
export function Checkbox({
  label,
  testID,
  checked,
  onChange,
}: {
  label: string;
  testID?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <Pressable
      testID={testID}
      accessibilityLabel={label}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      onPress={() => onChange(!checked)}
      style={styles.checkRow}
    >
      <View style={[styles.box, checked && styles.boxChecked]}>
        {checked && <View testID="checkbox-tick" style={styles.tick} />}
      </View>
      <Text style={styles.checkLabel}>{label}</Text>
    </Pressable>
  );
}
/** Several statements read as one list instead of a run of paragraphs. */
export function Bullets({ items }: { items: readonly string[] }) {
  return (
    <View style={styles.bullets}>
      {items.map((text) => (
        <View key={text} style={styles.bulletRow}>
          <Text aria-hidden style={styles.label}>
            •
          </Text>
          <Text style={styles.bulletText}>{text}</Text>
        </View>
      ))}
    </View>
  );
}
/** Sets the delete link apart from the page's everyday controls. */
export function Footer({ children }: { children: ReactNode }) {
  return <View style={styles.footer}>{children}</View>;
}
/** Signing out is one tap away from other controls, so it asks first. */
export function confirmSignOut(signOut: () => void) {
  Alert.alert(appAccount.logoutPrompt, undefined, [
    { text: messages.so.localGame.tabletop.cancel, style: "cancel" },
    { text: copy.pages.account.logout, onPress: signOut },
  ]);
}
export function Field({
  label,
  testID,
  value,
  onChange,
  keyboardType,
}: {
  label: string;
  testID?: string;
  value: string;
  onChange: (value: string) => void;
  keyboardType?: KeyboardTypeOptions;
}) {
  return (
    <View>
      <Label>{label}</Label>
      <TextInput
        testID={testID}
        accessibilityLabel={label}
        autoCapitalize="none"
        autoCorrect={false}
        spellCheck={false}
        keyboardType={keyboardType}
        // Each form has one field, and its buttons sit under the keyboard.
        // The return key closes the keyboard; it never submits the form.
        returnKeyType="done"
        onSubmitEditing={() => Keyboard.dismiss()}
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
  primary: {
    borderColor: theme.palette.walnut,
    borderRadius: theme.radii.primaryButton,
    backgroundColor: theme.palette.walnut,
    minHeight: theme.sizes.primaryButtonMinHeight,
  },
  selected: { backgroundColor: theme.palette.maple },
  disabled: { opacity: 0.5 },
  buttonText: {
    ...theme.typography.label,
    color: theme.colors.text,
    textAlign: "center",
  },
  primaryText: { color: theme.palette.white, fontSize: 15 },
  link: {
    alignSelf: "center",
    minHeight: theme.sizes.iconButton,
    justifyContent: "center",
    paddingHorizontal: theme.spacing[12],
  },
  linkText: {
    ...theme.typography.body,
    color: theme.colors.text,
    textAlign: "center",
    textDecorationLine: "underline",
  },
  dangerText: { color: theme.colors.danger },
  footer: {
    marginTop: theme.spacing[18],
    paddingTop: theme.spacing[10],
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.colors.textMuted,
  },
  checkRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: theme.spacing[12],
    minHeight: theme.sizes.iconButton,
    paddingVertical: theme.spacing[8],
  },
  box: {
    width: 24,
    height: 24,
    borderWidth: 2,
    borderColor: theme.colors.text,
    borderRadius: theme.spacing[6],
    backgroundColor: theme.colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  boxChecked: {
    borderColor: theme.palette.walnut,
    backgroundColor: theme.palette.walnut,
  },
  // Two borders of a small box, turned 45 degrees, draw the tick.
  tick: {
    width: 7,
    height: 12,
    marginTop: -2,
    borderRightWidth: 2,
    borderBottomWidth: 2,
    borderColor: theme.palette.white,
    transform: [{ rotate: "45deg" }],
  },
  checkLabel: { ...theme.typography.body, flex: 1, color: theme.colors.text },
  bullets: { gap: theme.spacing[8] },
  bulletRow: { flexDirection: "row", gap: theme.spacing[8] },
  bulletText: { ...theme.typography.body, flex: 1, color: theme.colors.text },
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
