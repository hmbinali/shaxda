import { BottomInset } from "@/features/BottomInset";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useFocusEffect, useRouter } from "expo-router";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { messages } from "@shaxda/i18n";
import { appLobby } from "@shaxda/i18n/app-lobby";
import { quickMatch as copy } from "@shaxda/i18n/quick-match";
import { theme } from "@/theme";
import type { QueueEntry } from "./transport";
import { loadQueueEntry, quickMatchClient as client } from "./runtime";

const online = messages.so.onlineGame;
const errorCopy = new Map<string, string>([
  ...Object.entries(copy.errors),
  ...Object.entries(online.errors),
  ["replaced", online.connection.replaced],
  ["signedOut", copy.accountNeeded],
  ["incomplete", copy.accountNeeded],
  ["pending", online.identity.pendingDeletion],
]);

function Action({
  label,
  onPress,
  testID,
  secondary = false,
}: {
  label: string;
  onPress: () => void;
  testID?: string;
  /** A quieter button, for an action that is not the way forward. */
  secondary?: boolean;
}) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      onPress={onPress}
      style={[styles.button, secondary && styles.secondaryButton]}
    >
      <Text style={[styles.buttonText, secondary && styles.secondaryText]}>
        {label}
      </Text>
    </Pressable>
  );
}

/** m:ss, for example 0:07 or 12:40. */
function clock(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

/** How long this search has run. It counts from the moment it is mounted. */
function Elapsed() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const started = Date.now();
    // Read the clock each second, so time spent in the background counts.
    const timer = setInterval(
      () => setSeconds(Math.floor((Date.now() - started) / 1000)),
      1000,
    );
    return () => clearInterval(timer);
  }, []);
  const time = clock(seconds);
  return (
    <Text
      testID="quickmatch-elapsed"
      accessibilityLabel={appLobby.searchElapsed.replace("{time}", time)}
      style={styles.elapsed}
    >
      {time}
    </Text>
  );
}

export default function SearchScreen() {
  const router = useRouter();
  const search = useSyncExternalStore(client.subscribe, client.snapshot);
  const [identity, setEntry] = useState<QueueEntry>();
  const request = useRef(0);
  const refresh = useCallback(() => {
    const attempt = ++request.current;
    const previous = client.snapshot();
    setEntry(undefined);
    void loadQueueEntry().then((next) => {
      if (attempt !== request.current) return;
      setEntry(next);
      if (
        previous === client.snapshot() &&
        previous.state === "error" &&
        ["pending", "signedOut", "incomplete"].includes(previous.code) &&
        next.kind === "eligible"
      )
        client.leave();
    });
  }, []);
  const routedPair = useRef<string | undefined>(undefined);
  useFocusEffect(
    useCallback(() => {
      refresh();
      return () => {
        request.current++;
      };
    }, [refresh]),
  );
  useEffect(() => () => client.leave(), []);
  useEffect(() => {
    if (search.state === "matched" && routedPair.current !== search.pairId) {
      const room = {
        pathname: "/online",
        params: { room: search.roomCode },
      } as const;
      if (routedPair.current) router.replace(room);
      else router.push(room);
      routedPair.current = search.pairId;
    } else if (
      routedPair.current &&
      (search.state === "waiting" ||
        search.state === "error" ||
        search.state === "cancelled")
    ) {
      routedPair.current = undefined;
      router.dismissTo("/quickmatch");
    } else if (search.state === "settled") routedPair.current = undefined;
  }, [router, search]);

  let entry = identity;
  if (search.state === "error") {
    if (search.code === "queueDisabled") entry = { kind: "disabled" };
    if (
      search.code === "pending" ||
      search.code === "signedOut" ||
      search.code === "incomplete"
    )
      entry = { kind: search.code };
  }
  const ready = ["idle", "cancelled", "settled", "error"].includes(
    search.state,
  );

  let panel;
  if (!ready) {
    const notice = search.state === "waiting" ? search.notice : undefined;
    const status =
      search.state === "matched"
        ? copy.matched
        : search.state === "reconnecting"
          ? online.notices.reconnecting
          : search.state === "handoff" || search.state === "connecting"
            ? online.form.busy
            : copy.searching;
    panel = (
      <>
        <ActivityIndicator color={theme.colors.textMuted} />
        {/* The timer stays outside the live region, or a screen reader
            would read it out every second. */}
        <View style={styles.statusRow}>
          <Text
            testID={`quickmatch-${search.state}`}
            accessibilityLiveRegion="polite"
            style={[styles.heading, styles.status]}
          >
            {status}
          </Text>
          <Elapsed />
        </View>
        {notice && (
          <Text
            testID={`quickmatch-${notice}`}
            accessibilityRole="alert"
            style={styles.body}
          >
            {copy.notices[notice]}
          </Text>
        )}
        {search.state === "waiting" && (
          <Text style={styles.body}>{copy.widening}</Text>
        )}
        <Action
          testID="quickmatch-cancel"
          label={copy.cancel}
          secondary
          onPress={() => client.cancel()}
        />
      </>
    );
  } else if (!entry) {
    panel = (
      <ActivityIndicator
        accessibilityLabel={online.form.busy}
        color={theme.colors.textMuted}
      />
    );
  } else if (entry.kind === "eligible") {
    panel = (
      <>
        <Text style={styles.heading}>{copy.alwaysRated}</Text>
        <Text testID="quickmatch-disclosure" style={styles.body}>
          {messages.so.ratedPlay.disclosure.rated}
        </Text>
        {!(
          search.state === "error" && search.code === "disclosureOutdated"
        ) && (
          <Action
            testID="quickmatch-start"
            label={copy.start}
            onPress={() => client.start(entry.ticket)}
          />
        )}
      </>
    );
  } else {
    const status =
      entry.kind === "disabled"
        ? copy.errors.queueDisabled
        : entry.kind === "pending"
          ? online.identity.pendingDeletion
          : entry.kind === "unavailable"
            ? online.identity.unavailable
            : copy.accountNeeded;
    panel = (
      <>
        <Text style={styles.body}>{status}</Text>
        {entry.kind === "signedOut" && (
          <Action
            label={online.identity.signInAction}
            onPress={() => router.push("/login")}
          />
        )}
        {entry.kind === "incomplete" && (
          <Action
            label={online.identity.completeRegistration}
            onPress={() => router.push("/register")}
          />
        )}
        {entry.kind === "unavailable" && (
          <Action label={online.identity.retry} onPress={refresh} />
        )}
      </>
    );
  }

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={styles.screen}
      contentContainerStyle={styles.content}
    >
      <View style={styles.panel}>
        {search.state === "error" && entry?.kind === "eligible" && (
          <Text
            testID={`quickmatch-error-${search.code}`}
            accessibilityRole="alert"
            style={styles.body}
          >
            {errorCopy.get(search.code) ?? online.connection.error}
          </Text>
        )}
        {panel}
      </View>
      <BottomInset />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: theme.colors.background },
  content: { padding: theme.spacing[24], gap: theme.spacing[20] },
  panel: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radii.card,
    padding: theme.spacing[20],
    gap: theme.spacing[16],
  },
  heading: {
    ...theme.typography.body,
    fontWeight: "700",
    color: theme.colors.text,
  },
  body: { ...theme.typography.body, color: theme.colors.textMuted },
  button: {
    borderRadius: theme.radii.primaryButton,
    minHeight: theme.sizes.primaryButtonMinHeight,
    paddingHorizontal: theme.spacing[16],
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.palette.walnut,
  },
  buttonText: { ...theme.typography.label, color: theme.palette.white },
  // Cream with a thin outline: visible on the white panel, quieter than walnut.
  secondaryButton: {
    minHeight: theme.sizes.secondaryButtonMinHeight,
    borderRadius: theme.radii.secondaryButton,
    backgroundColor: theme.palette.cream,
    borderWidth: 1,
    borderColor: theme.palette.umber,
  },
  secondaryText: { color: theme.colors.text },
  statusRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: theme.spacing[12],
  },
  status: { flex: 1 },
  elapsed: {
    ...theme.typography.body,
    color: theme.colors.textMuted,
    // Digits of one width, so the time does not shift as it counts.
    fontVariant: ["tabular-nums"],
  },
});
