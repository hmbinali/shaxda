// TODO(translation-review): Review composed Somali labels with the shared records copy.
import { getActingPlayer } from "@shaxda/game-engine";
import { messages } from "@shaxda/i18n";
import { useFocusEffect } from "expo-router";
import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import {
  AccessibilityInfo,
  AppState,
  Platform,
  Text,
  View,
} from "react-native";
import { Board } from "@/board";
import { routeTitles } from "@/navigation/titles";
import { matchDetail, type Match } from "./client";
import { buildReplayFrames, type ReplayFrame } from "./frames";
import { endReason, matchResult } from "./MatchScreen";
import { useRecords, useResource } from "./resource";
import {
  Button,
  Heading,
  Nav,
  Page,
  ReadView,
  ShareMatch,
  Words,
  gameCopy,
  matchCopy,
  nameOf,
  so,
  styles,
} from "./ui";

type ReplayStrings = {
  controls: Record<
    "play" | "pause" | "start" | "end" | "next" | "previous" | "speed",
    string
  >;
  unavailable: string;
  sharePosition: string;
  regionLabel: string;
};
const replayCopy = (
  messages.so as typeof messages.so & { matchReplay?: ReplayStrings }
).matchReplay;
export function readPosition(
  value: string | string[] | undefined,
  total: number,
) {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw || /[^0-9]/.test(raw)) return 0;
  const n = Number(raw);
  return Number.isSafeInteger(n) ? Math.min(n, total) : 0;
}

type Playback = {
  position: number;
  playing: boolean;
  forward: boolean;
  nonce: number;
};
type Command = {
  type: "toggle" | "pause" | "tick" | "previous" | "next" | "start" | "end";
  total: number;
};
function playback(s: Playback, { type, total }: Command): Playback {
  switch (type) {
    case "toggle":
      return s.playing
        ? { ...s, playing: false }
        : {
            ...s,
            playing: true,
            position: s.position === total ? 0 : s.position,
            forward: false,
          };
    case "pause":
      return s.playing ? { ...s, playing: false } : s;
    case "tick":
    case "next": {
      if (type === "tick" && !s.playing) return s;
      const position = Math.min(s.position + 1, total);
      return {
        position,
        playing: type === "tick" && position < total,
        forward: position > s.position,
        nonce: s.nonce + 1,
      };
    }
    case "previous":
      return {
        ...s,
        position: Math.max(0, s.position - 1),
        playing: false,
        forward: false,
      };
    case "start":
      return { ...s, position: 0, playing: false, forward: false };
    case "end":
      return { ...s, position: total, playing: false, forward: false };
  }
}
function description(data: Match, { state, cue }: ReplayFrame) {
  const name = (seat: "A" | "B") => nameOf(data.players[seat].participant);
  const a = gameCopy.announce;
  const lines: string[] = [];
  if (cue) {
    const action = cue.action;
    const player = name(action.player);
    switch (action.type) {
      case "place":
        lines.push([player, a.placed, action.point].join(" "));
        break;
      case "move":
        lines.push(
          [player, a.moved, action.from, a.movedTo, action.to].join(" "),
        );
        break;
      case "capture":
        lines.push([player, a.captured, action.point].join(" "));
        break;
      case "removeInitial":
        lines.push([player, a.removedInitial, action.point].join(" "));
        break;
      case "resign":
        lines.push(
          data.match.onlineEndReason
            ? endReason(data)
            : [player, a.resigned].join(" "),
        );
        break;
    }
    if (cue.jareLines.length)
      lines.push(
        a.jareFormed + " · " + cue.jareLines.map((l) => l.join("–")).join(", "),
      );
    if (cue.firstAdvantage)
      lines.push(
        [
          gameCopy.firstAdvantageLabel,
          name(cue.firstAdvantage.seat),
          matchCopy.details.firstAdvantageBy[cue.firstAdvantage.by],
        ].join(" · "),
      );
  }
  lines.push(gameCopy.phases[state.phase]);
  if (state.phase !== "gameOver") {
    lines.push(gameCopy.actingLabel + " · " + name(getActingPlayer(state)));
    if (
      getActingPlayer(state) !== state.currentPlayer &&
      state.phase === "movement"
    )
      lines.push(a.spaceMaking);
  }
  return lines.join(". ");
}

export function ReplayPlayer({
  frames,
  data,
  initial,
}: {
  frames: readonly ReplayFrame[];
  data: Match;
  initial: number;
}) {
  const total = frames.length - 1;
  const [s, dispatch] = useReducer(playback, {
    position: initial,
    playing: false,
    forward: false,
    nonce: 0,
  });
  const [speed, setSpeed] = useState(1);
  const [muted, setMuted] = useState(true);
  const send = useCallback(
    (type: Command["type"]) => dispatch({ type, total }),
    [total],
  );
  useFocusEffect(useCallback(() => () => send("pause"), [send]));
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state !== "active") send("pause");
    });
    return () => sub.remove();
  }, [send]);
  useEffect(() => {
    if (!s.playing) return;
    const timer = setTimeout(() => send("tick"), 1000 / speed);
    return () => clearTimeout(timer);
  }, [s.playing, s.position, speed, send]);
  const frame = frames[s.position];
  const lastAction = useMemo(
    () =>
      s.forward && frame.cue
        ? {
            action: frame.cue.action,
            formedJare: frame.cue.jareLines.length > 0,
            nonce: s.nonce,
          }
        : null,
    [s.forward, s.nonce, frame],
  );
  const c = replayCopy?.controls;
  const position = s.position + " / " + total;
  const cueText = position + " · " + description(data, frame);
  const announcement =
    s.position === total ? cueText + " · " + matchResult(data) : cueText;
  const previousPosition = useRef(s.position);
  useEffect(() => {
    const moved = previousPosition.current !== s.position;
    previousPosition.current = s.position;
    // accessibilityLiveRegion handles TalkBack. VoiceOver needs an announcement.
    if (Platform.OS === "ios" && moved && !s.playing)
      AccessibilityInfo.announceForAccessibility(announcement);
  }, [s.position, s.playing, announcement]);
  const targetLabel = (n: number) =>
    matchCopy.details.actions + " · " + n + " / " + total;
  return (
    <View
      onKeyDown={(event) => {
        if (
          event.nativeEvent.key === "ArrowLeft" ||
          event.nativeEvent.key === "ArrowRight"
        ) {
          event.stopPropagation();
          send(event.nativeEvent.key === "ArrowLeft" ? "previous" : "next");
        }
      }}
      style={{ gap: 12 }}
    >
      <Words>{nameOf(data.players.A.participant)}</Words>
      <View>
        <Board
          state={frame.state}
          interactive={false}
          selected={null}
          perspective="B"
          muted={muted}
          lastAction={lastAction}
          accessibilityLabel={
            replayCopy?.regionLabel ?? routeTitles["match/[id]/replay"]
          }
        />
        {s.position === total && (
          <View
            pointerEvents="none"
            style={[
              styles.card,
              {
                position: "absolute",
                bottom: 8,
                left: 8,
                right: 8,
                padding: 10,
              },
            ]}
          >
            <Heading>{matchResult(data)}</Heading>
            <Words>{endReason(data)}</Words>
          </View>
        )}
      </View>
      <Words>{nameOf(data.players.B.participant)}</Words>
      <Text
        accessibilityLiveRegion={s.playing ? "none" : "polite"}
        accessibilityLabel={announcement}
        style={styles.body}
      >
        {cueText}
      </Text>
      <View style={styles.row}>
        <Button
          label="|◀"
          accessibilityLabel={c?.start ?? targetLabel(0)}
          disabled={!s.position}
          onPress={() => send("start")}
        />
        <Button
          label="◀"
          accessibilityLabel={
            c?.previous ?? targetLabel(Math.max(0, s.position - 1))
          }
          disabled={!s.position}
          onPress={() => send("previous")}
        />
        <Button
          label={
            s.playing
              ? (c?.pause ?? so.pages.history.endReasons.idle)
              : (c?.play ?? so.progression.tabs.play)
          }
          onPress={() => send("toggle")}
        />
        <Button
          label="▶"
          accessibilityLabel={
            c?.next ?? targetLabel(Math.min(total, s.position + 1))
          }
          disabled={s.position === total}
          onPress={() => send("next")}
        />
        <Button
          label="▶|"
          accessibilityLabel={c?.end ?? targetLabel(total)}
          disabled={s.position === total}
          onPress={() => send("end")}
        />
      </View>
      <View style={styles.row}>
        {[0.5, 1, 2].map((v) => (
          <Button
            key={v}
            label={v + "×"}
            selected={v === speed}
            onPress={() => setSpeed(v)}
          />
        ))}
        <Button
          label={muted ? gameCopy.controls.soundOn : gameCopy.controls.soundOff}
          onPress={() => setMuted((v) => !v)}
        />
      </View>
      {data.visibility === "public" && (
        <ShareMatch
          id={data.match.id}
          position={s.position}
          label={replayCopy?.sharePosition ?? matchCopy.share.action}
        />
      )}
    </View>
  );
}
function checkReplay(data: Match) {
  if (data.replay.kind !== "ready") return null;
  const start = performance.now();
  const result = buildReplayFrames(data.replay, {
    ...data.match,
    players: data.players,
  });
  performance.measure?.("shaxda:replay-build", {
    start,
    end: performance.now(),
  });
  return result;
}

function CheckedReplay({
  data,
  built,
  a,
}: {
  data: Match;
  built: ReturnType<typeof checkReplay>;
  a?: string | string[];
}) {
  if (!built?.ok)
    return (
      <>
        <Words>{replayCopy?.unavailable ?? so.adminStats.unrecorded}</Words>
        <Nav
          href={{ pathname: "/match/[id]", params: { id: data.match.id } }}
          label={matchCopy.details.heading}
        />
      </>
    );
  const initial = readPosition(a, built.frames.length - 1);
  return (
    <ReplayPlayer
      key={initial}
      frames={built.frames}
      data={data}
      initial={initial}
    />
  );
}
export function ReplayScreen({ id, a }: { id: string; a?: string | string[] }) {
  const read = useRecords();
  const load = useCallback(async () => {
    const data = await read(matchDetail, { params: { id } });
    return { data, built: checkReplay(data) };
  }, [read, id]);
  const { value, retry } = useResource(load);
  return (
    <Page>
      <ReadView resource={value} retry={retry}>
        {(checked) => <CheckedReplay {...checked} a={a} />}
      </ReadView>
    </Page>
  );
}
