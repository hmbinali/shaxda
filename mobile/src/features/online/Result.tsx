import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Link } from "expo-router";
import { messages, siteContent } from "@shaxda/i18n";
import type { MatchRatingView } from "@shaxda/shared";
import type { PlayerId } from "@shaxda/game-engine";
import { useEquippedSkin } from "@/features/collection/equippedSkin";
import { renderResultSharePng } from "@/features/share/ResultShareCard";
import { useSharePng } from "@/features/share/useSharePng";
import { requestApi } from "@/net/web";
import { ratedLabel } from "@shaxda/i18n/rated-label";
import { Action, styles } from "./controls";
import type { RoomState } from "./roomState";
import { roomMode } from "./mode";

const { onlineGame: copy, localGame: local, ratedPlay } = messages.so;
const { rating, progression } = siteContent.so;
const retryDelays = [1000, 2000, 4000, 8000, 15000];
type Progress = {
  title: keyof typeof progression.title;
  level: number;
  dhibco: number;
};

function RatedResult({ id, seat }: { id: string | null; seat: PlayerId }) {
  const [decision, setDecision] = useState<MatchRatingView>();
  const [progress, setProgress] = useState<Progress>();
  const [attempt, setAttempt] = useState(0);
  const [canRetry, setCanRetry] = useState(false);
  useEffect(() => {
    if (!id) return;
    let live = true;
    let timer: ReturnType<typeof setTimeout>;
    let index = 0;
    async function load(matchId: string) {
      try {
        const next = await requestApi("matchRating", {
          params: { id: matchId },
        });
        if (!live) return;
        setDecision(next);
        if (next.status === "pending") {
          if (index < retryDelays.length)
            timer = setTimeout(() => void load(matchId), retryDelays[index++]);
          else setCanRetry(true);
        }
        if (next.status === "processed") {
          const owner = await requestApi("progress");
          if (live && owner.dhibco !== undefined)
            setProgress({
              dhibco: owner.dhibco,
              title: owner.title,
              level: owner.level,
            });
        }
      } catch {
        if (live) setCanRetry(true);
      }
    }
    void load(id);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [id, attempt]);
  const info = ratedLabel(true, decision);
  return (
    <>
      <Text style={styles.label}>{info.mode}</Text>
      {info.status && <Text style={styles.body}>{info.status}</Text>}
      {info.detail && <Text style={styles.body}>{info.detail}</Text>}
      {decision?.status === "processed" &&
        ([seat, seat === "A" ? "B" : "A"] as const).map((slot) => {
          const delta = decision.seats[slot];
          return (
            <View key={slot}>
              <Text style={styles.label}>
                {slot === seat ? copy.youLabel : copy.opponentLabel}
              </Text>
              <Text style={styles.body}>
                {rating.label} {delta.before} → {delta.after}
              </Text>
              <Text style={styles.body}>
                {rating.change.replace(
                  "{delta}",
                  delta.delta > 0 ? "+" + delta.delta : String(delta.delta),
                )}
              </Text>
              {delta.provisional && (
                <Text style={styles.body}>{rating.provisional}</Text>
              )}
            </View>
          );
        })}
      {decision?.corrected && (
        <Text style={styles.body}>{rating.corrected}</Text>
      )}
      {decision?.updating && <Text style={styles.body}>{rating.updating}</Text>}
      {decision?.status === "processed" && progress && (
        <View>
          <Text style={styles.label}>
            {progression.title[progress.title]} ·{" "}
            {progression.level.label.replace("{n}", String(progress.level))}
          </Text>
          <Text style={styles.body}>
            {progression.points.count.replace("{n}", String(progress.dhibco))}
          </Text>
        </View>
      )}
      {canRetry && (
        <Action
          label={copy.identity.retry}
          onPress={() => {
            setCanRetry(false);
            setAttempt((n) => n + 1);
          }}
        />
      )}
    </>
  );
}

export function Result({ room }: { room: RoomState }) {
  const { state, seat, status } = room;
  const equipped = useEquippedSkin();
  const { sharePng, failed } = useSharePng();
  if (state?.phase !== "gameOver" || !seat) return null;
  const sharer = room.presence?.players[seat];
  const save =
    status?.save?.matchNumber === room.rematch?.matchNumber
      ? status?.save
      : null;
  const id = save?.status === "saved" ? save.matchId : null;
  const outcome = !state.winner
    ? "draw"
    : state.winner === seat
      ? "win"
      : "loss";
  return (
    <View style={styles.result}>
      <Text
        accessibilityRole="header"
        maxFontSizeMultiplier={1.3}
        style={styles.heading}
      >
        {siteContent.so.pages.match.playerResult[outcome]}
      </Text>
      {room.end ? (
        <Text style={styles.body}>
          {
            copy.result.reasons[room.end.reason][
              room.end.winner === seat ? "winner" : "loser"
            ]
          }
        </Text>
      ) : (
        state.endReason && (
          <Text style={styles.body}>
            {local.result.reasons[state.endReason]}
          </Text>
        )
      )}
      {status?.rated === null ? (
        <Text style={styles.body}>{ratedPlay.result.notSaved}</Text>
      ) : (
        roomMode(room).accounts && (
          <>
            {status?.rated === false && (
              <>
                <Text style={styles.label}>{ratedPlay.mode.friendly}</Text>
                <Text style={styles.body}>{ratedPlay.friendlyPrivate}</Text>
              </>
            )}
            {status?.rated === true && (
              <RatedResult key={id} id={id} seat={seat} />
            )}
            {save?.status === "pending" && (
              <Text style={styles.body}>{copy.result.saving}</Text>
            )}
            {save?.status === "stalled" && (
              <Text style={styles.body}>{copy.result.notSaved}</Text>
            )}
            {id && (
              <Link href={{ pathname: "/match/[id]", params: { id } }} asChild>
                <Pressable accessibilityRole="link" style={styles.button}>
                  <Text style={styles.label}>{copy.result.viewMatch}</Text>
                </Pressable>
              </Link>
            )}
          </>
        )
      )}
      <Action
        label={siteContent.so.pages.match.share.action}
        onPress={() =>
          sharePng(() =>
            renderResultSharePng({
              state,
              seat,
              outcome,
              username:
                sharer?.kind === "account" ? (sharer.username ?? null) : null,
              equipped,
              rated: status?.rated,
            }),
          )
        }
      />
      {failed && (
        <Text accessibilityRole="alert" style={styles.error}>
          {progression.share.failed}
        </Text>
      )}
    </View>
  );
}
