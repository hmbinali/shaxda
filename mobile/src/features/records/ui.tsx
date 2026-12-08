// TODO(translation-review): Review composed Somali labels with the shared records copy.
import { messages, siteContent } from "@shaxda/i18n";
import { BottomInset } from "@/features/BottomInset";
import { Image } from "expo-image";
import { Link, Redirect, type Href } from "expo-router";
import { useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { theme } from "@/theme";
import type { History, Match } from "./client";
import type { Resource } from "./resource";
import { profile } from "@shaxda/i18n/records";
import { ratedLabel } from "@shaxda/i18n/rated-label";
import { moderation } from "@shaxda/i18n/moderation";
import { isBlocked, useBlocks } from "@/features/moderation/blocks";

export {
  computeStreak,
  formatDuration,
  formatMatchDate,
  formatMatchDateTime,
} from "./format";
export const so = siteContent.so;
export const historyCopy = so.pages.history;
export const matchCopy = so.pages.match;
export const gameCopy = messages.so.localGame;
export const seats = ["A", "B"] as const;
export const signed = (n: number) => (n > 0 ? "+" + n : String(n));
export function ratingChange(delta: number) {
  const { matches } = profile;
  if (delta === 0) return matches.rating.same;
  return matches.rating[delta > 0 ? "up" : "down"].replace(
    "{n}",
    String(Math.abs(delta)),
  );
}
export function Page({ children }: { children: ReactNode }) {
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={styles.page}
      contentContainerStyle={styles.content}
    >
      {children}
      <BottomInset />
    </ScrollView>
  );
}
export function Card({ children }: { children: ReactNode }) {
  return <View style={styles.card}>{children}</View>;
}
export function Heading({ children }: { children: ReactNode }) {
  return (
    <Text accessibilityRole="header" style={styles.heading}>
      {children}
    </Text>
  );
}
export function Words({ children }: { children: ReactNode }) {
  return <Text style={styles.body}>{children}</Text>;
}
export function Metric({ label, value }: { label: string; value: ReactNode }) {
  return (
    <View style={styles.metric}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}
export function Button({
  label,
  onPress,
  selected,
  disabled,
  accessibilityLabel,
  testID,
}: {
  label: string;
  onPress: () => void;
  selected?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
  testID?: string;
}) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled, selected }}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.button,
        selected && styles.selected,
        disabled && styles.disabled,
      ]}
    >
      <Text style={[styles.buttonLabel, selected && styles.light]}>
        {label}
      </Text>
    </Pressable>
  );
}
export function Nav({ href, label }: { href: Href; label: string }) {
  return (
    <Link asChild href={href}>
      <Pressable accessibilityRole="link" style={styles.button}>
        <Text style={styles.buttonLabel}>{label}</Text>
      </Pressable>
    </Link>
  );
}
export function ReadView<T>({
  resource,
  retry,
  children,
  loadingLabel = messages.so.onlineGame.form.busy,
  errorLabel = so.errorPage.unexpected.description,
}: {
  loadingLabel?: string;
  errorLabel?: string;
  resource: Resource<T>;
  retry: () => void;
  children: (value: T) => ReactNode;
}) {
  if (resource.kind === "ready") return <>{children(resource.data)}</>;
  if (resource.kind === "loading")
    return (
      <View accessibilityState={{ busy: true }} style={styles.row}>
        <ActivityIndicator color={theme.palette.walnut} />
        <Words>{loadingLabel}</Words>
      </View>
    );
  switch (resource.code) {
    case "signed-out":
      return <Nav href="/login" label={so.pages.login.title} />;
    case "incomplete-account":
      return <Nav href="/register" label={so.nav.completeRegistration} />;
    case "account-pending-deletion":
      return <Nav href="/account/delete" label={so.topBar.pendingDeletion} />;
    case "player-not-found":
    case "match-not-found":
      return <Redirect href="/+not-found" />;
    default:
      return (
        <Card>
          <Words>{errorLabel}</Words>
          <Button
            label={messages.so.onlineGame.identity.retry}
            onPress={retry}
          />
        </Card>
      );
  }
}
type Participant = History["rows"][number]["opponent"];
export function nameOf(p: Participant) {
  if (p.kind === "neutral") return so.neutralMember;
  return isBlocked(p.profile.username)
    ? moderation.blockedName
    : "@" + p.profile.username;
}
type Identity = Extract<Participant, { kind: "member" }>["profile"];
export function IdentityRow({
  profile,
  heading = false,
}: {
  profile: Identity;
  heading?: boolean;
}) {
  const [failed, setFailed] = useState<string | null>(null);
  const blocks = useBlocks();
  if (blocks.names.has(profile.username))
    return heading ? (
      <Heading>{moderation.blockedName}</Heading>
    ) : (
      <Nav
        href={{
          pathname: "/u/[username]",
          params: { username: profile.username },
        }}
        label={moderation.blockedName}
      />
    );
  return (
    <View style={styles.row}>
      {profile.avatarMode === "google" &&
      profile.imageUrl &&
      failed !== profile.imageUrl ? (
        <Image
          accessible={false}
          style={styles.avatar}
          source={{ uri: profile.imageUrl }}
          onError={() => setFailed(profile.imageUrl)}
        />
      ) : (
        <View style={[styles.avatar, { backgroundColor: profile.avatarColor }]}>
          <Text style={styles.initial}>{profile.initial}</Text>
        </View>
      )}
      {heading ? (
        <Heading>{"@" + profile.username}</Heading>
      ) : (
        <Nav
          href={{
            pathname: "/u/[username]",
            params: { username: profile.username },
          }}
          label={"@" + profile.username}
        />
      )}
    </View>
  );
}
export function Person({ participant }: { participant: Participant }) {
  return participant.kind === "neutral" ? (
    <Words>{so.neutralMember}</Words>
  ) : (
    <IdentityRow profile={participant.profile} />
  );
}
export function RatingLabel({
  match,
}: {
  match: Pick<Match["match"], "rated" | "ratingDecision" | "ratingCorrected">;
}) {
  const { mode, detail, status } = ratedLabel(
    match.rated,
    match.ratingDecision,
  );
  return (
    <Words>
      {[
        mode,
        status,
        detail,
        match.rated &&
          match.ratingCorrected &&
          !(
            match.ratingDecision?.status === "skipped" &&
            match.ratingDecision.reason === "invalidated"
          ) &&
          so.rating.corrected,
      ]
        .filter(Boolean)
        .join(" · ")}
    </Words>
  );
}
export function ShareMatch({
  id,
  position,
  label,
}: {
  id: string;
  position?: number;
  label: string;
}) {
  const [failed, setFailed] = useState(false);
  const url =
    "https://shaxda.app/match/" +
    id +
    (position === undefined ? "" : "?a=" + position);
  return (
    <>
      <Button
        label={label}
        testID="share-match"
        onPress={() => {
          setFailed(false);
          void Share.share({ message: url }).catch(() => setFailed(true));
        }}
      />
      {failed && (
        <Text selectable style={styles.body}>
          {matchCopy.share.failed} {url}
        </Text>
      )}
    </>
  );
}

export const styles = StyleSheet.create({
  page: { backgroundColor: theme.colors.background },
  content: { padding: 20, gap: 16, paddingBottom: 48 },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radii.card,
    padding: 16,
    gap: 10,
  },
  row: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 },
  heading: { ...theme.typography.heading, color: theme.colors.text },
  body: { ...theme.typography.body, color: theme.colors.text },
  label: {
    ...theme.typography.label,
    color: theme.colors.textMuted,
    flexShrink: 1,
  },
  value: {
    ...theme.typography.body,
    color: theme.colors.text,
    flexShrink: 1,
    fontVariant: ["tabular-nums"],
  },
  metric: {
    flexDirection: "row",
    alignItems: "baseline",
    flexWrap: "wrap",
    gap: 8,
    justifyContent: "space-between",
  },
  button: {
    backgroundColor: theme.palette.cream,
    borderRadius: theme.radii.secondaryButton,
    paddingHorizontal: 14,
    paddingVertical: 8,
    minHeight: 44,
    justifyContent: "center",
    alignSelf: "flex-start",
    maxWidth: "100%",
  },
  selected: { backgroundColor: theme.palette.walnut },
  disabled: { opacity: 0.5 },
  light: { color: theme.palette.paper },
  buttonLabel: { ...theme.typography.label, color: theme.palette.walnut },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  initial: { ...theme.typography.label, color: theme.palette.white },
});
