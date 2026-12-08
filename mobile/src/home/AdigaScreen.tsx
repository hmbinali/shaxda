import { appLegalCopy, messages, siteContent } from "@shaxda/i18n";
import * as Browser from "expo-web-browser";
import { CONTACT_EMAIL, moderation } from "@shaxda/i18n/moderation";
import {
  Link,
  router,
  useIsFocused,
  useLocalSearchParams,
  type Href,
} from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { readAccount, type AccountState } from "@/auth/account";
import { subscribeSession } from "@/auth/session";
import { CollectionEntry } from "@/features/collection/CollectionEntry";
import { AccountScreen } from "@/features/account/AccountScreen";
import { renderProfileSharePng } from "@/features/share/ProfileShareCard";
import { useSharePng } from "@/features/share/useSharePng";
import { setSoundEnabled, setHapticsEnabled, useFeelPreferences } from "@/feel";
import { siteOrigin } from "@/net/origins";
import { requestApi } from "@/net/web";
import { theme } from "@/theme";
import { homeCopy } from "./copy";

const { so } = siteContent;

function Entry({ href, label, id }: { href: Href; label: string; id: string }) {
  return (
    <Link href={href} asChild>
      <Pressable accessibilityRole="link" testID={id} style={styles.row}>
        <Text style={styles.label}>{label}</Text>
      </Pressable>
    </Link>
  );
}

function ProfileShareEntry({ username }: { username: string }) {
  const { sharePng, failed } = useSharePng();
  return (
    <>
      <Pressable
        accessibilityRole="button"
        style={styles.row}
        onPress={() =>
          sharePng(async () => {
            const profile = await requestApi("profile", {
              params: { username },
            });
            return renderProfileSharePng(profile);
          })
        }
      >
        <Text style={styles.label}>{so.pages.account.shareProfile}</Text>
      </Pressable>
      {failed && (
        <Text accessibilityRole="alert" style={styles.body}>
          {so.progression.share.failed}
        </Text>
      )}
    </>
  );
}

function AccountEntries() {
  const [account, setAccount] = useState<AccountState | "unavailable" | null>(
    null,
  );
  const [attempt, setAttempt] = useState(0);
  // A sign-in or sign-out elsewhere drops the old state and reads again.
  // The read effect's cleanup ignores any read the new attempt supersedes.
  useEffect(
    () =>
      subscribeSession(() => {
        setAccount(null);
        setAttempt((n) => n + 1);
      }),
    [],
  );
  useEffect(() => {
    let current = true;
    void readAccount().then(
      (value) => {
        if (current) setAccount(value);
      },
      () => {
        if (current) setAccount("unavailable");
      },
    );
    return () => {
      current = false;
    };
  }, [attempt]);
  if (!account) return <ActivityIndicator color={theme.palette.walnut} />;
  if (account === "unavailable")
    return (
      <View>
        <Text style={styles.body}>
          {messages.so.onlineGame.identity.unavailable}
        </Text>
        <Pressable
          accessibilityRole="button"
          style={styles.row}
          onPress={() => setAttempt((n) => n + 1)}
        >
          <Text style={styles.label}>
            {messages.so.onlineGame.identity.retry}
          </Text>
        </Pressable>
      </View>
    );
  switch (account.status) {
    case "signedOut":
      return (
        <>
          <Entry href="/login" label={so.nav.login} id="account-login" />
          <CollectionEntry />
        </>
      );
    case "incomplete":
      return (
        <Entry
          href="/register"
          label={so.nav.completeRegistration}
          id="account-register"
        />
      );
    case "pendingDeletion":
      return (
        <Entry
          href="/account/delete"
          label={so.topBar.pendingDeletion}
          id="account-deletion"
        />
      );
    case "complete":
      return (
        <>
          <Text style={styles.username}>{account.settings.username}</Text>
          <CollectionEntry />
          <Entry
            href={{
              pathname: "/u/[username]",
              params: { username: account.settings.username },
            }}
            label={so.pages.account.profileLink}
            id="account-profile"
          />
          <ProfileShareEntry
            key={account.settings.username}
            username={account.settings.username}
          />
          <Entry href="/history" label={so.nav.history} id="account-history" />
          <Entry
            href={{ pathname: "/account", params: { view: "settings" } }}
            label={so.pages.account.title}
            id="account-settings"
          />
        </>
      );
  }
}

// The selected filter chips use walnut too; the platform default is iOS green.
const switchTrack = { true: theme.palette.walnut } as const;
// iOS already draws a white knob; Android would use its teal theme accent.
const switchThumb = theme.palette.white;

function Preferences() {
  const { sound, haptics } = useFeelPreferences();
  return (
    <>
      <View style={styles.row}>
        <Text style={styles.label}>{so.progression.menu.sound}</Text>
        <Switch
          accessibilityLabel={so.progression.menu.sound}
          trackColor={switchTrack}
          thumbColor={switchThumb}
          value={sound}
          onValueChange={setSoundEnabled}
        />
      </View>
      <View style={styles.row}>
        <Text style={styles.label}>{so.progression.menu.vibration}</Text>
        <Switch
          accessibilityLabel={so.progression.menu.vibration}
          trackColor={switchTrack}
          thumbColor={switchThumb}
          value={haptics}
          onValueChange={setHapticsEnabled}
        />
      </View>
      <Entry
        href="/learn/hage"
        label={homeCopy.replayTutorial}
        id="account-tutorial"
      />
    </>
  );
}

// Apple 5.1.1(i): the privacy policy and terms open from inside the app.
function LegalEntries() {
  const legal = siteOrigin() + so.pages.legal.path;
  const rows = [
    { id: "account-privacy", label: appLegalCopy.privacy, url: legal },
    {
      id: "account-terms",
      label: appLegalCopy.terms,
      url: legal + "#shuruudaha",
    },
    // UGC safety §6.4: the published contact, also the Support URL's address.
    {
      id: "account-contact",
      label: moderation.contact,
      url: "mailto:" + CONTACT_EMAIL,
    },
  ];
  return (
    <>
      {rows.map(({ id, label, url }) => (
        <Pressable
          key={id}
          testID={id}
          accessibilityRole="link"
          accessibilityHint={
            url.startsWith("mailto:") ? undefined : appLegalCopy.opensInBrowser
          }
          style={styles.row}
          onPress={() =>
            void (url.startsWith("mailto:")
              ? Linking.openURL(url).catch(() => undefined)
              : Browser.openBrowserAsync(url))
          }
        >
          <Text style={styles.label}>{label}</Text>
        </Pressable>
      ))}
    </>
  );
}

export default function AdigaScreen() {
  const focused = useIsFocused();
  const { view } = useLocalSearchParams<{ view?: string }>();
  if (view === "settings")
    return (
      <View style={styles.page}>
        <Pressable
          accessibilityRole="button"
          style={styles.row}
          onPress={() => router.setParams({ view: undefined })}
        >
          <Text style={styles.label}>{so.progression.tabs.me}</Text>
        </Pressable>
        <AccountScreen route="account" />
      </View>
    );
  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <Text accessibilityRole="header" style={styles.heading}>
        {so.progression.tabs.me}
      </Text>
      {focused && <AccountEntries />}
      <Preferences />
      <LegalEntries />
    </ScrollView>
  );
}

const { colors, typography, radii, sizes, spacing } = theme;
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  content: {
    width: "100%",
    maxWidth: 620,
    alignSelf: "center",
    padding: spacing[18],
    gap: spacing[10],
  },
  heading: {
    ...typography.heading,
    color: colors.text,
    marginVertical: spacing[6],
  },
  username: { ...typography.body, color: colors.textMuted },
  row: {
    minHeight: sizes.secondaryButtonMinHeight,
    borderRadius: radii.card,
    paddingHorizontal: spacing[18],
    paddingVertical: spacing[8],
    alignItems: "center",
    flexDirection: "row",
    gap: spacing[12],
    backgroundColor: colors.surface,
  },
  label: { ...typography.body, flex: 1, color: colors.text, fontWeight: "600" },
  body: { ...typography.body, color: colors.textMuted },
});
