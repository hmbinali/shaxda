import { useCallback, useEffect, useRef, useState } from "react";
import { BottomInset } from "@/features/BottomInset";
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ScrollViewInstance,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { messages, siteContent } from "@shaxda/i18n";
import { appLobby } from "@shaxda/i18n/app-lobby";
import { quickMatch } from "@shaxda/i18n/quick-match";
import {
  guestDisplayNameSchema,
  isNameAllowed,
  roomCodeSchema,
} from "@shaxda/shared";
import {
  createInvite,
  guestId,
  type RoomInvite,
  type RoomSeat,
} from "@/net/invite";
import { readIdentity, type LobbyIdentity } from "@/net/identity";
import { turnstileSiteKey } from "@/net/origins";
import { Turnstile } from "./Turnstile";
import { TermsLine } from "@/features/moderation/TermsLine";
import { Action, errorText, styles } from "./controls";
import { loadGuestName, saveGuestName } from "./guestName";
import { theme } from "@/theme";

const { onlineGame: copy, ratedPlay: rated } = messages.so;
const nameNotAllowed = siteContent.so.accountErrors.reserved;

const caret = theme.palette.walnut;
// iOS draws the caret and a soft highlight from one colour. Android paints
// the highlight at full strength, so it gets a light colour to keep the
// selected text readable.
const selection = Platform.OS === "ios" ? caret : theme.palette.honey;
type Field = "name" | "code";

/** An error is shown under the field it is about, or under the action that failed. */
type ErrorPlace = "name" | "code" | "create";
type Problem = { at: ErrorPlace; text: string };

function ProblemLine({
  problem,
  at,
}: {
  problem: Problem | null;
  at: ErrorPlace;
}) {
  if (problem?.at !== at) return null;
  return (
    <Text
      testID={`online-error-${at}`}
      accessibilityRole="alert"
      style={styles.error}
    >
      {problem.text}
    </Text>
  );
}

export function Lobby({
  code = "",
  onJoin,
}: {
  code?: string;
  onJoin: (invite: RoomInvite) => void;
}) {
  const router = useRouter();
  const [input, setInput] = useState(code);
  const [name, setName] = useState("");
  const [identity, setIdentity] = useState<LobbyIdentity>();
  const [explicitGuest, setExplicitGuest] = useState(false);
  const [ratedRequest, setRatedRequest] = useState(false);
  const [error, setError] = useState<Problem | null>(null);
  // Typing in a field answers the error under it.
  const clearError = (at: ErrorPlace) =>
    setError((shown) => (shown?.at === at ? null : shown));
  const [working, setWorking] = useState(false);
  const [challenge, setChallenge] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const busy = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  // A returning guest starts with the name they last played under.
  useEffect(() => {
    let active = true;
    void loadGuestName().then((saved) => {
      // Never over a name that is already being typed.
      if (active && saved) setName((typed) => typed || saved);
    });
    return () => {
      active = false;
    };
  }, []);
  const [focused, setFocused] = useState<Field | null>(null);
  const scroll = useRef<ScrollViewInstance>(null);
  // The code and its button are last on the page. Once the keyboard is up,
  // the page scrolls so both sit above it.
  const codeFocused = focused === "code";
  useEffect(() => {
    if (!codeFocused) return;
    const reveal = () => scroll.current?.scrollToEnd({ animated: true });
    if (Keyboard.isVisible()) reveal();
    const shown = Keyboard.addListener("keyboardDidShow", reveal);
    return () => shown.remove();
  }, [codeFocused]);
  /** What both fields share: the theme's caret, and a border that shows focus. */
  const field = (which: Field) => ({
    style: [
      styles.input,
      local.field,
      focused === which && local.focused,
      error?.at === which && local.refused,
    ],
    selectionColor: selection,
    cursorColor: caret,
    onFocus: () => setFocused(which),
    onBlur: () => setFocused((now) => (now === which ? null : now)),
  });
  useFocusEffect(
    useCallback(() => {
      let active = true;
      // A session may change on another screen while this route stays mounted.
      setIdentity(undefined);
      setExplicitGuest(false);
      setRatedRequest(false);
      void readIdentity().then(async (value) => {
        if (!active) return;
        setIdentity(value);
        if (!code || refresh !== 0 || value.status !== "complete") return;
        // Complete accounts can follow an invite or a matched queue handoff
        // directly. A guest first supplies their own display name.
        busy.current = true;
        setWorking(true);
        try {
          const id = await guestId();
          if (active)
            onJoin({ roomCode: code, guestId: id, seat: { kind: "account" } });
        } catch {
          if (active) setError({ at: "code", text: copy.connection.error });
        } finally {
          if (active) {
            busy.current = false;
            setWorking(false);
          }
        }
      });
      return () => {
        active = false;
      };
    }, [code, onJoin, refresh]),
  );
  const account = identity?.status === "complete" ? identity.account : null;
  const guestAllowed = identity?.status === "signedOut" || explicitGuest;
  const ready = !!account || guestAllowed;
  const guestNotice =
    identity &&
    identity.status !== "complete" &&
    identity.status !== "signedOut"
      ? identity.status
      : null;
  const siteKey = turnstileSiteKey();

  const cancel = useCallback(() => {
    setChallenge(false);
    busy.current = false;
    setWorking(false);
  }, []);
  const failedCheck = useCallback(() => {
    cancel();
    setError({ at: "create", text: copy.errors.turnstileFailed });
  }, [cancel]);

  async function enter(create: boolean, token?: string) {
    setChallenge(false);
    try {
      const seat: RoomSeat = account
        ? { kind: "account" }
        : {
            kind: "guest",
            displayName: guestDisplayNameSchema.parse(name.trim()),
          };
      const id = await guestId();
      if (!mounted.current) return;
      const roomCode = create
        ? await createInvite(seat, token, ratedRequest)
        : roomCodeSchema.parse(input.trim().toUpperCase());
      if (!mounted.current) return;
      // The name got a guest into a room, so the next visit starts with it.
      if (seat.kind === "guest") void saveGuestName(seat.displayName);
      onJoin({
        roomCode,
        guestId: id,
        seat,
        creatorRequestedRated: create && !!account && ratedRequest,
      });
    } catch (err) {
      if (!mounted.current) return;
      const code = err instanceof Error ? err.message : "";
      setError({ at: create ? "create" : "code", text: errorText(code) });
      if (account) {
        setIdentity(undefined);
        setRatedRequest(false);
        setRefresh((n) => n + 1);
      }
    } finally {
      if (mounted.current) {
        busy.current = false;
        setWorking(false);
      }
    }
  }
  function start(create: boolean) {
    if (!ready || busy.current) return;
    setError(null);
    if (!account && !guestDisplayNameSchema.safeParse(name.trim()).success) {
      setError({ at: "name", text: copy.errors.nameRequired });
      return;
    }
    // UGC safety §3: the server drops a filtered name; say why first.
    if (!account && !isNameAllowed(name.trim())) {
      setError({ at: "name", text: nameNotAllowed });
      return;
    }
    if (
      !create &&
      !roomCodeSchema.safeParse(input.trim().toUpperCase()).success
    ) {
      setError({ at: "code", text: copy.errors.roomNotFound });
      return;
    }
    if (create && !siteKey && !__DEV__) {
      // Only local builds may skip Turnstile; the server rejects a release
      // request without a token.
      setError({ at: "create", text: copy.errors.createFailed });
      return;
    }
    Keyboard.dismiss();
    busy.current = true;
    setWorking(true);
    if (create && siteKey) setChallenge(true);
    else void enter(create);
  }
  return (
    <View style={styles.page}>
      {/* Padding on iOS only; Android's own window resize is left alone.
          The Turnstile sheet stays outside, over the whole page. */}
      <KeyboardAvoidingView
        testID="online-form"
        style={local.fill}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          ref={scroll}
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          accessibilityElementsHidden={challenge}
        >
          <Text accessibilityRole="header" style={styles.heading}>
            {appLobby.heading}
          </Text>
          <View style={styles.card}>
            {!identity && <Text style={styles.body}>{copy.form.busy}</Text>}
            {account && (
              <Text style={styles.body}>
                {copy.identity.completePrefix} {account.username}
              </Text>
            )}
            {guestNotice && (
              <>
                <Text style={styles.body}>{copy.identity[guestNotice]}</Text>
                {!explicitGuest && (
                  <Action
                    label={copy.identity.continueAsGuest}
                    onPress={() => setExplicitGuest(true)}
                  />
                )}
                {guestNotice === "unavailable" && (
                  <Action
                    label={copy.identity.retry}
                    disabled={working}
                    onPress={() => {
                      setIdentity(undefined);
                      setExplicitGuest(false);
                      setRefresh((n) => n + 1);
                    }}
                  />
                )}
              </>
            )}
            {guestAllowed && (
              <>
                <Text style={styles.label}>{copy.nameLabel}</Text>
                <TextInput
                  testID="online-guest-name"
                  {...field("name")}
                  accessibilityLabel={copy.nameLabel}
                  editable={!working}
                  maxLength={40}
                  value={name}
                  onChangeText={(value) => {
                    setName(value);
                    clearError("name");
                  }}
                  // With a code in place, the name is the last thing missing.
                  returnKeyType={input.trim() ? "go" : "done"}
                  onSubmitEditing={() => {
                    if (input.trim()) start(false);
                  }}
                  placeholder={copy.form.namePlaceholder}
                  placeholderTextColor={theme.colors.textMuted}
                />
                <ProblemLine problem={error} at="name" />
                {/* Last in the card, right above the two actions it governs. */}
                <TermsLine />
              </>
            )}
          </View>
          {identity?.status === "complete" && identity.quickMatch === true && (
            <Action
              label={quickMatch.start}
              disabled={working}
              onPress={() => router.push("/quickmatch")}
            />
          )}
          {/* Creating a room is the main path, so it comes before the code. */}
          <View testID="online-create-card" style={styles.card}>
            {account && (
              <>
                <Text style={styles.label}>{rated.create.legend}</Text>
                <View style={styles.row}>
                  {[false, true].map((value) => (
                    <Action
                      key={String(value)}
                      label={value ? rated.mode.rated : rated.mode.friendly}
                      selected={ratedRequest === value}
                      disabled={working}
                      onPress={() => setRatedRequest(value)}
                    />
                  ))}
                </View>
                <Text style={styles.body}>
                  {ratedRequest
                    ? rated.disclosure.rated
                    : rated.disclosure.friendly}
                </Text>
              </>
            )}
            <Action
              label={copy.createRoom}
              primary={!input}
              disabled={!ready || working}
              onPress={() => start(true)}
            />
            <ProblemLine problem={error} at="create" />
          </View>
          <View testID="online-join-card" style={styles.card}>
            <Text style={styles.label}>{copy.roomCodeLabel}</Text>
            <TextInput
              testID="online-room-code"
              {...field("code")}
              accessibilityLabel={copy.roomCodeLabel}
              autoCapitalize="characters"
              autoCorrect={false}
              editable={!working}
              value={input}
              onChangeText={(value) => {
                setInput(value);
                clearError("code");
              }}
              returnKeyType="go"
              onSubmitEditing={() => start(false)}
              placeholder={copy.form.codePlaceholder}
              placeholderTextColor={theme.colors.textMuted}
            />
            <ProblemLine problem={error} at="code" />
            <Action
              label={copy.joinRoom}
              primary={!!input}
              onPress={() => start(false)}
              disabled={!ready || working}
            />
          </View>
          {working && <Text style={styles.body}>{copy.form.busy}</Text>}
          <BottomInset />
        </ScrollView>
      </KeyboardAvoidingView>
      {challenge && (
        <Turnstile
          siteKey={siteKey}
          onToken={(token) => void enter(true, token)}
          onError={failedCheck}
          onCancel={cancel}
        />
      )}
    </View>
  );
}

const local = StyleSheet.create({
  fill: { flex: 1 },
  // The border is always there, so focusing a field does not move its text.
  field: { borderWidth: 2, borderColor: "transparent", paddingHorizontal: 12 },
  focused: { borderColor: theme.palette.walnut },
  refused: { borderColor: theme.colors.danger },
});
