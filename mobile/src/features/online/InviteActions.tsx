import { useState } from "react";
import { Share, Text, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { messages, siteContent } from "@shaxda/i18n";
import { inviteUrl } from "@/net/invite";
import { Action, styles } from "./controls";

export function InviteActions({ code }: { code: string }) {
  const [notice, setNotice] = useState("");
  const copy = messages.so.onlineGame;
  async function invite(share: boolean) {
    try {
      if (share) await Share.share({ message: inviteUrl(code) });
      else {
        const copied = await Clipboard.setStringAsync(code);
        setNotice(copied ? copy.copied : copy.connection.error);
      }
    } catch {
      setNotice(copy.connection.error);
    }
  }
  return (
    <View style={styles.card}>
      <Text style={styles.label}>{copy.roomCodeLabel}</Text>
      <Text selectable style={styles.heading}>
        {code}
      </Text>
      <View style={styles.row}>
        <Action label={copy.copyLink} onPress={() => void invite(false)} />
        <Action
          label={siteContent.so.progression.share.invite}
          onPress={() => void invite(true)}
        />
      </View>
      {!!notice && (
        <Text accessibilityLiveRegion="polite" style={styles.body}>
          {notice}
        </Text>
      )}
    </View>
  );
}
