import { useState, type ReactNode } from "react";
import { AccessibilityInfo, Share, Text, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { messages, siteContent } from "@shaxda/i18n";
import { inviteUrl } from "@/net/invite";
import { Action, styles } from "./controls";

/**
 * The room code with its copy and share actions. `compact` is the short
 * form for the menu of a game that has already started.
 */
export function InviteActions({
  code,
  compact = false,
  extra,
}: {
  code: string;
  compact?: boolean;
  /** More buttons for the same row of the compact form. */
  extra?: ReactNode;
}) {
  const [notice, setNotice] = useState("");
  const copy = messages.so.onlineGame;
  async function invite(share: boolean) {
    try {
      if (share) await Share.share({ message: inviteUrl(code) });
      else {
        const copied = await Clipboard.setStringAsync(code);
        setNotice(copied ? copy.copied : copy.connection.error);
        // The menu shows the notice in a live region; the waiting room
        // changes the button's label, which a screen reader does not read.
        if (copied && !compact)
          AccessibilityInfo.announceForAccessibility(copy.copied);
      }
    } catch {
      setNotice(copy.connection.error);
    }
  }
  const actions = (
    <View style={styles.row}>
      <Action label={copy.copyLink} onPress={() => void invite(false)} />
      <Action
        label={siteContent.so.progression.share.invite}
        onPress={() => void invite(true)}
      />
      {compact && extra}
    </View>
  );
  const status = !!notice && (
    <Text accessibilityLiveRegion="polite" style={styles.body}>
      {notice}
    </Text>
  );
  if (compact)
    return (
      <View style={styles.gap}>
        <Text selectable style={styles.label}>
          {copy.roomCodeLabel} · {code}
        </Text>
        {actions}
        {status}
      </View>
    );
  // The waiting room: sending the invite is the one thing to do, so it is
  // the full-width primary button. The copy button answers in its own label,
  // so the page does not move when the code is copied.
  return (
    <View style={styles.card}>
      <Text style={styles.label}>{copy.roomCodeLabel}</Text>
      <Text selectable style={styles.heading}>
        {code}
      </Text>
      <View style={styles.gap}>
        <Action
          primary
          label={siteContent.so.progression.share.invite}
          onPress={() => void invite(true)}
        />
        <Action
          label={notice === copy.copied ? copy.copied : copy.copyLink}
          onPress={() => void invite(false)}
        />
      </View>
      {notice !== copy.copied && status}
    </View>
  );
}
