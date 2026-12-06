// TODO(translation-review): Review composed Somali labels with the shared records copy.
import { getActingPlayer } from "@shaxda/game-engine";
import { matchReplay as replayCopy } from "@shaxda/i18n/records";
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
import { readPosition } from "./replay/position";
import { matchDetail, type Match } from "./client";
import { buildReplayFrames, type ReplayFrame } from "./replay/frames";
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
  styles,
} from "./ui";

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
  if (!cue) lines.push(replayCopy.startPosition);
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
        replayCopy.firstAdvantage[cue.firstAdvantage.by].replace(
          "{name}",
          name(cue.firstAdvantage.seat),
        ),
      );
  }
  lines.push(
    cue?.phaseEntered
      ? replayCopy.phaseEntered.replace(
          "{phase}",
          gameCopy.phases[cue.phaseEntered],
        )
      : gameCopy.phases[state.phase],
  );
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
  const c = replayCopy.controls;
  const position = s.position + " / " + total;
  const actionText = description(data, frame);
  const cueText = position + " · " + actionText;
  const counter = replayCopy.counter
    .replace("{position}", String(s.position))
    .replace("{total}", String(total));
  const announcement = [
    counter,
    actionText,
    s.position === total && matchResult(data),
  ]
    .filter(Boolean)
    .join(". ");
  const previousPosition = useRef(s.position);
  useEffect(() => {
    const moved = previousPosition.current !== s.position;
    previousPosition.current = s.position;
    // accessibilityLiveRegion handles TalkBack. VoiceOver needs an announcement.
    if (Platform.OS === "ios" && moved && !s.playing)
      AccessibilityInfo.announceForAccessibility(announcement);
  }, [s.position, s.playing, announcement]);
  return (
    <View
      accessibilityHint={replayCopy.keyboardHelp}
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
          replayCue={frame.cue}
          accessibilityLabel={replayCopy.regionLabel}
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
          accessibilityLabel={c.start}
          disabled={!s.position}
          onPress={() => send("start")}
        />
        <Button
          testID="replay-previous"
          label="◀"
          accessibilityLabel={c.previous}
          disabled={!s.position}
          onPress={() => send("previous")}
        />
        <Button
          testID="replay-play"
          label={s.playing ? c.pause : c.play}
          onPress={() => send("toggle")}
        />
        <Button
          testID="replay-next"
          label="▶"
          accessibilityLabel={c.next}
          disabled={s.position === total}
          onPress={() => send("next")}
        />
        <Button
          label="▶|"
          accessibilityLabel={c.end}
          disabled={s.position === total}
          onPress={() => send("end")}
        />
      </View>
      <View style={styles.row}>
        {[0.5, 1, 2].map((v) => (
          <Button
            key={v}
            label={v + "×"}
            accessibilityLabel={c.speed + " " + v + "×"}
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
          label={replayCopy.sharePosition}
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
        <Words>{replayCopy.unavailable}</Words>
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
      <ReadView
        resource={value}
        retry={retry}
        loadingLabel={replayCopy.loading}
      >
        {(checked) => <CheckedReplay {...checked} a={a} />}
      </ReadView>
    </Page>
  );
}
