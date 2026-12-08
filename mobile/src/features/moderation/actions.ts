// Native sheets for reporting and blocking another player
// (docs/mobile/release/ugc-safety.md §4–§5). No new dependencies: iOS uses
// ActionSheetIOS, Android an Alert.
import { ActionSheetIOS, Alert, Linking, Platform } from "react-native";
import * as Clipboard from "expo-clipboard";
import { appGame } from "@shaxda/i18n/app-game";
import { CONTACT_EMAIL, moderation as copy } from "@shaxda/i18n/moderation";
import { ApiError, requestApi } from "@/net/web";

type Choice = { label: string; destructive?: boolean };

/** Resolves to the chosen index, or null when the sheet is cancelled. */
export function choose(
  title: string,
  choices: Choice[],
  message?: string,
): Promise<number | null> {
  return new Promise((resolve) => {
    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          title,
          message,
          options: [...choices.map((choice) => choice.label), copy.cancel],
          cancelButtonIndex: choices.length,
          destructiveButtonIndex: choices.flatMap((choice, index) =>
            choice.destructive ? [index] : [],
          ),
        },
        (index) => resolve(index < choices.length ? index : null),
      );
      return;
    }
    // An Android dialog holds three buttons, so a longer list relies on a
    // tap outside the dialog to cancel.
    Alert.alert(
      title,
      message,
      [
        ...choices.map((choice, index) => ({
          text: choice.label,
          style: choice.destructive
            ? ("destructive" as const)
            : ("default" as const),
          onPress: () => resolve(index),
        })),
        ...(choices.length < 3
          ? [
              {
                text: copy.cancel,
                style: "cancel" as const,
                onPress: () => resolve(null),
              },
            ]
          : []),
      ],
      { cancelable: true, onDismiss: () => resolve(null) },
    );
  });
}

/** The sheet names the player when the room knows a name. */
export async function choosePlayerAction(
  name?: string | null,
): Promise<"report" | "block" | null> {
  const index = await choose(name || copy.playerActions, [
    { label: copy.report },
    { label: copy.block, destructive: true },
  ]);
  return index === 0 ? "report" : index === 1 ? "block" : null;
}

export function confirmBlock(): Promise<boolean> {
  return new Promise((resolve) =>
    Alert.alert(
      copy.blockTitle,
      copy.blockBody,
      [
        { text: copy.cancel, style: "cancel", onPress: () => resolve(false) },
        {
          text: copy.block,
          style: "destructive",
          onPress: () => resolve(true),
        },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    ),
  );
}

const reasons = ["name", "behaviour", "other"] as const;
type Reason = (typeof reasons)[number];
export type ReportSubject = {
  /** The name the reporter saw; it goes into the email subject. */
  name: string;
  roomCode?: string;
  /** Null when only email can carry the report (a guest seat with no name). */
  target:
    | { kind: "account"; username: string }
    | { kind: "guest"; displayName: string; roomCode: string }
    | null;
  context: "profile" | "room";
};

export function reportEmailUrl(subject: ReportSubject, reason: Reason) {
  const title = (subject.roomCode ? copy.emailSubjectRoom : copy.emailSubject)
    .replace("{name}", subject.name)
    .replace("{room}", subject.roomCode ?? "");
  return (
    "mailto:" +
    CONTACT_EMAIL +
    "?subject=" +
    encodeURIComponent(title) +
    "&body=" +
    encodeURIComponent(copy.reasons[reason])
  );
}

async function sendByEmail(subject: ReportSubject, reason: Reason) {
  try {
    await Linking.openURL(reportEmailUrl(subject, reason));
  } catch {
    // No mail app is set up. Nothing was sent, so say where to write and
    // let the player take the address with them.
    Alert.alert(copy.reportByEmail, undefined, [
      {
        text: appGame.moderation.copyAddress,
        onPress: () => void Clipboard.setStringAsync(CONTACT_EMAIL),
      },
      { text: appGame.moderation.close, style: "cancel" },
    ]);
  }
}

/**
 * Complete accounts report through the API. Guests, signed-out players and
 * any failed request fall back to an email draft, so a report is never lost.
 */
export async function reportPlayer(subject: ReportSubject) {
  const index = await choose(
    copy.reasonTitle,
    reasons.map((reason) => ({ label: copy.reasons[reason] })),
    copy.contact + ": " + CONTACT_EMAIL,
  );
  if (index === null) return;
  const reason = reasons[index]!;
  if (!subject.target) return sendByEmail(subject, reason);
  try {
    await requestApi("reportPlayer", {
      body: { target: subject.target, context: subject.context, reason },
    });
    Alert.alert(copy.reportReceived);
  } catch (error) {
    if (error instanceof ApiError && error.code === "report-limit")
      Alert.alert(copy.reportLimit);
    else await sendByEmail(subject, reason);
  }
}
