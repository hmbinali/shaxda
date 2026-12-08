import { appLegalCopy, messages, siteContent } from "@shaxda/i18n";
import { appRecords } from "@shaxda/i18n/app-records";
import Constants from "expo-constants";
import { Image } from "expo-image";
import * as Browser from "expo-web-browser";
import { CONTACT_EMAIL, moderation } from "@shaxda/i18n/moderation";
import {
  Link,
  router,
  useIsFocused,
  useLocalSearchParams,
  type Href,
} from "expo-router";
import { useCallback, useEffect, useState, type ReactNode } from "react";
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
import { useCollection } from "@/features/collection/equippedSkin";
import { AccountScreen } from "@/features/account/AccountScreen";
import { displayScaleCap } from "@/features/account/controls";
import { saveBlock, useBlocks } from "@/features/moderation/blocks";
import { renderProfileSharePng } from "@/features/share/ProfileShareCard";
import { useSharePng } from "@/features/share/useSharePng";
import {
  haptic,
  playSound,
  setSoundEnabled,
  setHapticsEnabled,
  useFeelPreferences,
} from "@/feel";
import { preloadSounds } from "@/feel/sound";
import { siteOrigin } from "@/net/origins";
import { requestApi } from "@/net/web";
import { theme } from "@/theme";
import { homeCopy } from "./copy";

const { so } = siteContent;
const copy = appRecords.adiga;
type Account = AccountState | "unavailable" | null;
type Settings = Extract<AccountState, { status: "complete" }>["settings"];

// Every row that leads to another screen, the browser or a mail draft.
function Chevron() {
  return (
    <Text aria-hidden style={styles.chevron}>
      ›
    </Text>
  );
}

function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <Text accessibilityRole="header" style={styles.section}>
      {children}
    </Text>
  );
}

function Entry({ href, label, id }: { href: Href; label: string; id: string }) {
  return (
    <Link href={href} asChild>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={label}
        testID={id}
        style={styles.row}
      >
        <Text style={styles.label}>{label}</Text>
        <Chevron />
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

// A sign-in or sign-out elsewhere drops the old state and reads again, and so
// does coming back to the list. The last state stays on screen while it reads.
function useAccount(active: boolean) {
  const [account, setAccount] = useState<Account>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(
    () =>
      subscribeSession(() => {
        setAccount(null);
        setAttempt((n) => n + 1);
      }),
    [],
  );
  useEffect(() => {
    if (!active) return;
    // The cleanup ignores any read that a newer one supersedes.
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
  }, [attempt, active]);
  return { account, retry: () => setAttempt((n) => n + 1) };
}

// The level and title come from the collection store, which already reads the
// owner's progress for the boards and stones row.
function ProfileCard({ settings }: { settings: Settings }) {
  const { progress } = useCollection();
  const [failed, setFailed] = useState<string | null>(null);
  const { username, imageUrl } = settings;
  return (
    <View testID="account-profile-card" style={styles.profile}>
      {settings.avatarMode === "google" && imageUrl && failed !== imageUrl ? (
        <Image
          accessible={false}
          style={styles.avatar}
          source={{ uri: imageUrl }}
          onError={() => setFailed(imageUrl)}
        />
      ) : (
        <View
          style={[styles.avatar, { backgroundColor: settings.avatarColor }]}
        >
          {/* Past this scale the letter leaves its circle. */}
          <Text
            aria-hidden
            maxFontSizeMultiplier={displayScaleCap}
            style={styles.initial}
          >
            {settings.initial}
          </Text>
        </View>
      )}
      <View style={styles.profileWords}>
        <Text style={styles.username}>{"@" + username}</Text>
        {progress?.title && (
          <Text style={styles.body}>
            {so.progression.title[progress.title]} ·{" "}
            {so.progression.level.label.replace("{n}", String(progress.level))}
          </Text>
        )}
      </View>
    </View>
  );
}

// The top of the page says who is playing, or how to become someone.
function Identity({ account, retry }: { account: Account; retry: () => void }) {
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
          onPress={retry}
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
      return <ProfileCard settings={account.settings} />;
  }
}

function PlayerEntries({ username }: { username: string }) {
  return (
    <>
      <SectionTitle>{copy.sections.games}</SectionTitle>
      <Entry
        href={{ pathname: "/u/[username]", params: { username } }}
        label={so.pages.account.profileLink}
        id="account-profile"
      />
      <Entry href="/history" label={so.nav.history} id="account-history" />
      <CollectionEntry />
      <ProfileShareEntry key={username} username={username} />
    </>
  );
}

// The selected filter chips use walnut too; the platform default is iOS green.
const switchTrack = { true: theme.palette.walnut } as const;
// iOS already draws a white knob; Android would use its teal theme accent.
const switchThumb = theme.palette.white;

// Switching a preference on answers with the cue for placing a stone, so the
// player hears or feels what the switch controls. Switching it off is silent.
function changeSound(on: boolean) {
  setSoundEnabled(on);
  // playSound drops a cue that is not decoded yet, and this page has no board
  // to warm the sounds, so the sample waits for the warm-up that
  // setSoundEnabled started.
  if (on) void preloadSounds().then(() => playSound("place"));
}
function changeHaptics(on: boolean) {
  setHapticsEnabled(on);
  if (on) void haptic("place");
}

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
          onValueChange={changeSound}
        />
      </View>
      <View style={styles.row}>
        <Text style={styles.label}>{so.progression.menu.vibration}</Text>
        <Switch
          accessibilityLabel={so.progression.menu.vibration}
          trackColor={switchTrack}
          thumbColor={switchThumb}
          value={haptics}
          onValueChange={changeHaptics}
        />
      </View>
    </>
  );
}

// UGC safety §5.2: the account's block list, with a way back for each name.
// Before this the only place to unblock was that player's own profile.
function BlockedPlayers() {
  const blocks = useBlocks(true);
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  // No list from the server yet, so there is nothing true to show.
  if (!blocks.available) return null;
  const names = [...blocks.names].sort();
  async function unblock(name: string) {
    setFailed(false);
    if ((await saveBlock(name, false)) !== "saved") setFailed(true);
  }
  return (
    <>
      <Pressable
        testID="account-blocked"
        accessibilityRole="button"
        accessibilityLabel={copy.blocked.title + ", " + names.length}
        accessibilityState={{ expanded: open }}
        style={styles.row}
        onPress={() => setOpen((value) => !value)}
      >
        <Text style={styles.label}>{copy.blocked.title}</Text>
        <Text style={styles.count}>{names.length}</Text>
        <Text
          aria-hidden
          style={[styles.chevron, open ? styles.pointUp : styles.pointDown]}
        >
          ›
        </Text>
      </Pressable>
      {open && (
        <View testID="account-blocked-list" style={styles.blocked}>
          {!names.length && (
            <Text style={styles.body}>{copy.blocked.empty}</Text>
          )}
          {names.map((name) => (
            <View key={name} style={styles.blockedRow}>
              <Text style={styles.blockedName}>{"@" + name}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={moderation.unblock + ": @" + name}
                style={styles.unblock}
                onPress={() => void unblock(name)}
              >
                <Text style={styles.unblockLabel}>{moderation.unblock}</Text>
              </Pressable>
            </View>
          ))}
          {failed && (
            <Text accessibilityRole="alert" style={styles.body}>
              {so.accountDelete.errors.requestFailed}
            </Text>
          )}
        </View>
      )}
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
          accessibilityLabel={label}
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
          <Chevron />
        </Pressable>
      ))}
    </>
  );
}

// The store version, so a player can say which build a problem is in.
function AppVersion() {
  const config = Constants.expoConfig;
  if (!config?.version) return null;
  return (
    <Text testID="app-version" style={styles.version}>
      {`${config.name} ${config.version}`}
    </Text>
  );
}

export default function AdigaScreen() {
  const focused = useIsFocused();
  const { view } = useLocalSearchParams<{ view?: string }>();
  const settings = view === "settings";
  const { account, retry } = useAccount(focused && !settings);
  const closeSettings = useCallback(
    () => router.setParams({ view: undefined }),
    [],
  );
  if (settings)
    return (
      <View style={styles.page}>
        {/* The account page is a view of this tab, so it has no stack
            header. This is the same round back button, drawn here. */}
        <View style={styles.backBar}>
          <Pressable
            testID="account-back"
            accessibilityRole="button"
            accessibilityLabel={so.progression.tabs.me}
            hitSlop={8}
            style={styles.back}
            onPress={closeSettings}
          >
            <View style={styles.backMark} />
          </Pressable>
        </View>
        {/* After a sign-out the tab goes back to its list, as a guest. */}
        <AccountScreen route="account" onSignedOut={closeSettings} />
      </View>
    );
  const member =
    account && account !== "unavailable" && account.status === "complete"
      ? account.settings
      : null;
  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <Text
        accessibilityRole="header"
        maxFontSizeMultiplier={displayScaleCap}
        style={styles.heading}
      >
        {so.progression.tabs.me}
      </Text>
      <Identity account={account} retry={retry} />
      {member && <PlayerEntries username={member.username} />}
      <SectionTitle>{copy.sections.settings}</SectionTitle>
      {member && (
        <Entry
          href={{ pathname: "/account", params: { view: "settings" } }}
          label={so.pages.account.title}
          id="account-settings"
        />
      )}
      <Preferences />
      {member && <BlockedPlayers />}
      <SectionTitle>{copy.sections.help}</SectionTitle>
      <Entry
        href="/learn/hage"
        label={homeCopy.replayTutorial}
        id="account-tutorial"
      />
      <LegalEntries />
      <AppVersion />
    </ScrollView>
  );
}

const { colors, palette, typography, radii, sizes, spacing } = theme;
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  backBar: { paddingHorizontal: spacing[16], paddingVertical: spacing[4] },
  back: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
    shadowColor: palette.walnut,
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  // A chevron drawn from two edges of a turned square.
  backMark: {
    width: 11,
    height: 11,
    marginLeft: 4,
    borderLeftWidth: 2.2,
    borderBottomWidth: 2.2,
    borderColor: colors.text,
    transform: [{ rotate: "45deg" }],
  },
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
  profile: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[14],
    padding: spacing[16],
    borderRadius: radii.card,
    backgroundColor: colors.surface,
  },
  avatar: {
    width: sizes.profileAvatar,
    height: sizes.profileAvatar,
    borderRadius: sizes.profileAvatar / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  initial: { ...typography.heading, color: palette.white },
  profileWords: { flex: 1, gap: spacing[2] },
  username: {
    ...typography.label,
    fontSize: 18,
    lineHeight: 24,
    color: colors.text,
  },
  section: {
    ...typography.label,
    fontSize: 12,
    letterSpacing: 1,
    textTransform: "uppercase",
    color: colors.textMuted,
    marginTop: spacing[10],
    marginHorizontal: spacing[4],
  },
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
  chevron: { fontSize: 24, color: colors.textMuted },
  // A row that opens in place turns its chevron down, and up once open.
  pointDown: { transform: [{ rotate: "90deg" }] },
  pointUp: { transform: [{ rotate: "-90deg" }] },
  count: {
    ...typography.body,
    color: colors.textMuted,
    fontVariant: ["tabular-nums"],
  },
  blocked: {
    gap: spacing[8],
    paddingHorizontal: spacing[18],
    paddingVertical: spacing[12],
    borderRadius: radii.card,
    backgroundColor: colors.surface,
  },
  blockedRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing[8],
  },
  blockedName: { ...typography.body, flexShrink: 1, color: colors.text },
  unblock: {
    minHeight: sizes.iconButton,
    justifyContent: "center",
    paddingHorizontal: spacing[14],
    borderRadius: radii.secondaryButton,
    backgroundColor: palette.cream,
  },
  unblockLabel: { ...typography.label, color: palette.walnut },
  body: { ...typography.body, color: colors.textMuted },
  version: {
    ...typography.caption,
    color: colors.textMuted,
    textAlign: "center",
    marginTop: spacing[10],
  },
});
