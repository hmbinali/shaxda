import { useEffect, useState } from "react";
import { Image, Pressable, Text, View } from "react-native";
import { messages, siteContent } from "@shaxda/i18n";
import { moderation } from "@shaxda/i18n/moderation";
import type { GameState, PlayerId } from "@shaxda/game-engine";
import { allowedGoogleAvatarUrl, type ServerMessage } from "@shaxda/shared";
import type { GameStatus } from "@shaxda/shared/game-view";
import { PlayerRail, SeatText } from "@/features/local/PlayerRail";
import { requestApi } from "@/net/web";
import { styles } from "./controls";

type SeatPlayer = Extract<ServerMessage, { type: "presence" }>["players"]["A"];
export function Player({
  player,
  label,
  opponent,
  hidden = false,
  rail,
  onActions,
}: {
  player: SeatPlayer;
  label: string;
  opponent?: boolean;
  /** A blocked player: no name, avatar or rating (UGC safety §5.2). */
  hidden?: boolean;
  rail?: {
    state: GameState;
    seat: PlayerId;
    counts: GameStatus["players"][PlayerId];
  };
  /** Opens report and block for this seat (UGC safety §4). */
  onActions?: () => void;
}) {
  const account = player?.kind === "account" && !hidden ? player : null;
  const username = account?.username;
  const [record, setRecord] = useState<{ username: string; label: string }>();
  const rating =
    opponent && record?.username === username ? record?.label : null;
  useEffect(() => {
    if (!opponent || !username) return;
    let live = true;
    void requestApi("playerRating", { params: { username } })
      .then((view) => {
        if (!live) return;
        const parts: string[] = [];
        if ("title" in view && view.title)
          parts.push(siteContent.so.progression.title[view.title]);
        if (view.rated)
          parts.push(
            (view.provisional
              ? siteContent.so.rating.provisional
              : siteContent.so.rating.label) +
              " " +
              view.rating,
          );
        setRecord({ username, label: parts.join(" · ") });
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [opponent, username]);
  const avatar = account?.avatar;
  const url =
    avatar?.mode === "google" && allowedGoogleAvatarUrl(avatar.imageUrl);
  const name = hidden
    ? moderation.blockedName
    : (account?.username ??
      player?.displayName ??
      messages.so.onlineGame.emptySlot);
  const snapshot = url ? (
    <Image
      source={{ uri: url }}
      accessibilityIgnoresInvertColors
      style={{ width: 36, height: 36, borderRadius: 18 }}
    />
  ) : avatar ? (
    <View
      style={{
        backgroundColor: avatar.color,
        width: 36,
        height: 36,
        borderRadius: 18,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text style={styles.light}>{avatar.initial}</Text>
    </View>
  ) : null;

  if (rail) {
    const local = messages.so.localGame;
    return (
      <PlayerRail
        state={rail.state}
        player={rail.seat}
        name={name}
        trailing={
          onActions && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={moderation.playerActions}
              hitSlop={6}
              style={styles.more}
              onPress={onActions}
            >
              <View style={styles.dot} />
              <View style={styles.dot} />
              <View style={styles.dot} />
            </Pressable>
          )
        }
      >
        <View style={styles.row}>
          {snapshot}
          <SeatText style={styles.body}>
            {label}
            {rating ? " · " + rating : ""}
          </SeatText>
        </View>
        <View style={styles.row}>
          {rail.state.phase === "placement" && (
            <SeatText style={styles.label}>
              {local.inHandLabel} {rail.counts.inHand}
            </SeatText>
          )}
          <SeatText style={styles.label}>
            {local.onBoardLabel} {rail.counts.onBoard}
          </SeatText>
          <SeatText style={styles.label}>
            {local.capturedLabel} {rail.counts.captured}
          </SeatText>
        </View>
      </PlayerRail>
    );
  }

  return (
    <View style={styles.row}>
      {snapshot}
      <View>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.body}>
          {name}
          {rating ? " · " + rating : ""}
        </Text>
      </View>
    </View>
  );
}
