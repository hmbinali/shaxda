import { useEffect, useState } from "react";
import { Image, Text, View } from "react-native";
import { messages, siteContent } from "@shaxda/i18n";
import { allowedGoogleAvatarUrl, type ServerMessage } from "@shaxda/shared";
import { requestApi } from "@/net/web";
import { styles } from "./controls";

type SeatPlayer = Extract<ServerMessage, { type: "presence" }>["players"]["A"];
export function Player({
  player,
  label,
  opponent,
}: {
  player: SeatPlayer;
  label: string;
  opponent?: boolean;
}) {
  const account = player?.kind === "account" ? player : null;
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
  return (
    <View style={styles.row}>
      {url ? (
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
      ) : null}
      <View>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.body}>
          {(account ? username : player?.displayName) ??
            messages.so.onlineGame.emptySlot}
          {rating ? " · " + rating : ""}
        </Text>
      </View>
    </View>
  );
}
