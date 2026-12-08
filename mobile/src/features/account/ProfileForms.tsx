import { useEffect, useState } from "react";
import { Image, Text, View } from "react-native";
import { router } from "expo-router";
import { appAccount } from "@shaxda/i18n/app-account";
import { normalizeUsername, validateChosenUsername } from "@shaxda/shared";
import { type AccountState, accountRequest } from "@/auth/account";
import { AccountError, signOut } from "@/auth/session";
import {
  Button,
  Field,
  Footer,
  Heading,
  Label,
  Notice,
  TextLink,
  accountDate,
  accountDateTime,
  confirmSignOut,
  copy,
  displayScaleCap,
  useAction,
} from "./controls";
import { theme } from "@/theme";
import { TermsLine } from "@/features/moderation/TermsLine";

type Mode = "google" | "initial";
type Incomplete = Extract<AccountState, { status: "incomplete" }>;
type Settings = Extract<AccountState, { status: "complete" }>["settings"];
// The same check the server runs, including the name filter (UGC safety §3).
function selectedName(input: string) {
  const result = validateChosenUsername(input);
  if (!result.ok)
    throw new AccountError(
      result.reason === "reserved" ? "reserved" : "invalid",
    );
  return result.username;
}
// What the owner reads under the name field while typing. The rule is the
// shared one that `selectedName` and the server run; nothing is decided here.
function nameCheck(name: string) {
  if (!name) return null;
  const result = validateChosenUsername(name);
  if (result.ok)
    return { tone: "ok", text: "✓ " + appAccount.usernameFormatOk } as const;
  if (result.reason === "reserved")
    return { tone: "error", text: copy.accountErrors.reserved } as const;
  // A name that is only too short is still being typed: the rule, not in red.
  return {
    tone: result.reason === "tooShort" ? "hint" : "error",
    text: copy.accountErrors.invalid,
  } as const;
}
const checkColors = {
  ok: theme.colors.text,
  hint: theme.colors.textMuted,
  error: theme.colors.danger,
} as const;
/** The public name field: lower case as it is typed, checked as it is typed. */
function UsernameField({
  testID,
  value,
  onChange,
  check = true,
}: {
  testID?: string;
  value: string;
  onChange: (value: string) => void;
  check?: boolean;
}) {
  const state = check ? nameCheck(value) : null;
  return (
    <View style={{ gap: theme.spacing[6] }}>
      <Field
        testID={testID}
        label={copy.pages.register.usernameLabel}
        value={value}
        onChange={(text) => onChange(normalizeUsername(text))}
      />
      {state && (
        <Text
          testID="username-check"
          accessibilityLiveRegion="polite"
          style={{
            ...theme.typography.caption,
            color: checkColors[state.tone],
          }}
        >
          {state.text}
        </Text>
      )}
    </View>
  );
}
function Avatar({
  mode,
  name,
  imageUrl,
  color,
}: {
  mode: Mode;
  name: string;
  imageUrl: string | null;
  color: string;
}) {
  const size = theme.sizes.profileAvatar;
  if (mode === "google" && imageUrl)
    return (
      <Image
        accessibilityLabel={copy.pages.register.googleAvatar}
        source={{ uri: imageUrl }}
        style={{ width: size, height: size, borderRadius: size / 2 }}
      />
    );
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text
        testID="avatar-letter"
        maxFontSizeMultiplier={displayScaleCap}
        style={{ ...theme.typography.heading, color: theme.palette.white }}
      >
        {name.slice(0, 1).toUpperCase()}
      </Text>
    </View>
  );
}
function AvatarChoice({
  mode,
  choose,
}: {
  mode: Mode;
  choose: (mode: Mode) => void;
}) {
  const labels = copy.pages.register;
  return (
    <>
      <Button
        testID="avatar-initial"
        role="radio"
        checked={mode === "initial"}
        label={labels.initialAvatar}
        onPress={() => choose("initial")}
      />
      <Button
        role="radio"
        checked={mode === "google"}
        label={labels.googleAvatar}
        onPress={() => choose("google")}
      />
      <Label>{labels.googleDisclosure}</Label>
    </>
  );
}
export function Register({
  me,
  refresh,
}: {
  me: Incomplete;
  refresh: () => void;
}) {
  const [name, setName] = useState("");
  const [mode, setMode] = useState<Mode>("initial");
  const { busy, error, clearError, run } = useAction();
  const labels = copy.pages.register;
  function changeName(value: string) {
    if (value !== name) clearError();
    setName(value);
  }
  return (
    <>
      <Heading fit>{labels.title}</Heading>
      <Label>{labels.body}</Label>
      <UsernameField
        testID="register-username"
        value={name}
        onChange={changeName}
      />
      <TermsLine />
      {!!me.suggestions.length && <Label>{labels.suggestionsLabel}</Label>}
      {me.suggestions.map((choice) => (
        <Button
          key={choice}
          label={choice}
          onPress={() => changeName(choice)}
        />
      ))}
      <Label>{labels.avatarLabel}</Label>
      <Avatar
        name={name}
        mode={mode}
        color={me.registration.avatarColor}
        imageUrl={me.registration.imageUrl}
      />
      <AvatarChoice
        mode={mode}
        choose={(choice) => {
          if (choice !== mode) clearError();
          setMode(choice);
        }}
      />
      <Notice text={error} />
      <Button
        testID="register-submit"
        tone="primary"
        label={labels.confirm}
        disabled={busy || !validateChosenUsername(name).ok}
        onPress={() =>
          void run(async () => {
            await accountRequest("register", {
              username: selectedName(name),
              avatarMode: mode,
            });
            refresh();
          })
        }
      />
      <Button
        testID="register-logout"
        label={copy.pages.account.logout}
        onPress={() => confirmSignOut(() => void run(signOut))}
        disabled={busy}
      />
      <Footer>
        <TextLink
          testID="register-delete"
          tone="danger"
          label={copy.pages.account.deleteLink}
          onPress={() => router.push("/account/delete")}
        />
      </Footer>
    </>
  );
}
export function AvatarSettings({ settings }: { settings: Settings }) {
  const [mode, setMode] = useState(settings.avatarMode);
  const { busy, error, run } = useAction();
  return (
    <>
      <Heading>{copy.pages.register.avatarLabel}</Heading>
      <Avatar
        mode={mode}
        color={settings.avatarColor}
        imageUrl={settings.imageUrl}
        name={settings.username}
      />
      <AvatarChoice mode={mode} choose={setMode} />
      <Notice text={error} />
      <Button
        tone="primary"
        label={copy.pages.account.saveAvatar}
        disabled={busy}
        onPress={() =>
          void run(async () => {
            await accountRequest("changeAvatar", { avatarMode: mode });
            router.replace("/account");
          })
        }
      />
    </>
  );
}

function OwnerProgress({ username }: { username: string }) {
  const [progress, setProgress] =
    useState<Awaited<ReturnType<typeof accountRequest<"progress">>>>();
  useEffect(() => {
    let active = true;
    void accountRequest("progress").then(
      (value) => {
        if (active) setProgress(value);
      },
      () => {},
    );
    return () => {
      active = false;
    };
  }, []);
  const heading = <Heading>{progress?.firstName ?? username}</Heading>;
  if (!progress || progress.dhibco === undefined) return heading;
  const words = copy.progression;
  return (
    <>
      {heading}
      <Label>{words.title[progress.title]}</Label>
      <Label>{words.level.label.replace("{n}", String(progress.level))}</Label>
      <Label>
        {words.points.count.replace("{n}", String(progress.dhibco))}
      </Label>
      {progress.nextAt !== null && (
        <Label>
          {words.level.progress
            .replace("{n}", String(progress.dhibco))
            .replace("{m}", String(progress.nextAt))}
        </Label>
      )}
    </>
  );
}
export function SettingsForm({
  settings,
  refresh,
}: {
  settings: Settings;
  refresh: () => void;
}) {
  const [name, setName] = useState(settings.username);
  const { busy, error, clearError, run } = useAction();
  const labels = copy.pages.account;
  const [openedAt] = useState(Date.now);
  const cooling =
    settings.nextChangeAt !== null && settings.nextChangeAt > openedAt;
  return (
    <>
      <Avatar
        mode={settings.avatarMode}
        color={settings.avatarColor}
        name={settings.username}
        imageUrl={settings.imageUrl}
      />
      <OwnerProgress username={settings.username} />
      <Label>
        {labels.emailLabel} · {settings.email}
      </Label>
      <Label>
        {labels.joinedLabel} · {accountDate(settings.joinedAt)}
      </Label>
      <Button
        label={labels.profileLink}
        onPress={() =>
          router.push({
            pathname: "/u/[username]",
            params: { username: settings.username },
          })
        }
      />
      <Button
        label={copy.nav.history}
        onPress={() => router.push("/history")}
      />
      <UsernameField
        value={name}
        check={!cooling && name !== settings.username}
        onChange={(value) => {
          if (value !== name) clearError();
          setName(value);
        }}
      />
      {cooling && (
        <Label>
          {labels.nextChangeLabel} · {accountDateTime(settings.nextChangeAt!)}
        </Label>
      )}
      <Button
        label={labels.saveUsername}
        disabled={busy || cooling || !validateChosenUsername(name).ok}
        onPress={() =>
          void run(async () => {
            await accountRequest("changeUsername", {
              username: selectedName(name),
            });
            refresh();
          })
        }
      />
      <Button
        label={copy.pages.register.avatarLabel}
        onPress={() => router.push("/account/avatar")}
      />
      <Button
        testID="settings-logout"
        label={labels.logout}
        disabled={busy}
        onPress={() => confirmSignOut(() => void run(signOut))}
      />
      <Notice text={error} />
      <Footer>
        <TextLink
          testID="settings-delete"
          tone="danger"
          label={labels.deleteLink}
          onPress={() => router.push("/account/delete")}
        />
      </Footer>
    </>
  );
}
