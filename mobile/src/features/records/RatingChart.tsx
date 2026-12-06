// TODO(translation-review): Review composed Somali labels with the shared records copy.
import { messages } from "@shaxda/i18n";
import { useState } from "react";
import { View } from "react-native";
import { theme } from "@/theme";
import type { Profile } from "./client";
import {
  Button,
  dayWindowLabel,
  Card,
  Heading,
  Metric,
  Nav,
  Words,
  formatMatchDate,
  historyCopy as h,
  matchCopy,
  so,
  signed,
  ratingChange,
  styles,
} from "./ui";

export type Days = 7 | 30 | 90;
type Window = Extract<Profile["ratingHistory"], { kind: "window" }>;
type ChartCopy = Partial<
  Record<
    | "title"
    | "summary"
    | "highLow"
    | "peakCaption"
    | "empty"
    | "unavailable"
    | "listPartial"
    | "firstGame",
    string
  >
>;
type ComparisonCopy = {
  title: string;
  privacy: string;
  empty: string;
  unavailable: string;
  lastMeeting: string;
  rating: { above: string; below: string; equal: string; unavailable: string };
};
const copy = so.pages.profile as typeof so.pages.profile & {
  ratingHistory?: ChartCopy;
  headToHead?: ComparisonCopy;
};
function fill(template: string, values: Record<string, string | number>) {
  return template.replace(/\{(\w+)\}/g, (token, key: string) =>
    values[key] === undefined ? token : String(values[key]),
  );
}

// A horizontal segment holds the last recorded rating until the next event.
// The last point ends the line even when the date axis continues to asOf.
function StepChart({ window, label }: { window: Window; label: string }) {
  const [width, setWidth] = useState(0);
  const { start, points } = window;
  if (!start || !points.length) return null;
  const ratings = [
    start.rating,
    ...points.map((p) => p.after),
    window.low ?? start.rating,
    window.high ?? start.rating,
  ];
  const min = Math.min(...ratings),
    max = Math.max(...ratings);
  const x = (at: number) =>
    8 +
    ((width - 16) * (at - window.windowStart)) /
      Math.max(1, window.asOf - window.windowStart);
  const y = (rating: number) =>
    max === min ? 52 : 94 - (84 * (rating - min)) / (max - min);
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{
        height: 104,
        backgroundColor: theme.palette.cream,
        borderRadius: 10,
      }}
    >
      {width > 16 &&
        points.map((point, index) => {
          const prevX = x(index ? points[index - 1].endedAt : start.at),
            prevY = y(index ? points[index - 1].after : start.rating);
          const nextX = x(point.endedAt),
            nextY = y(point.after);
          const line = {
            position: "absolute",
            backgroundColor: theme.palette.walnut,
          } as const;
          const peak = window.peak.inWindow && point.peak;
          return (
            <View
              key={point.matchId}
              accessible={false}
              pointerEvents="none"
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
              }}
            >
              <View
                style={[
                  line,
                  {
                    left: prevX,
                    top: prevY,
                    width: Math.max(1, nextX - prevX),
                    height: 2,
                  },
                ]}
              />
              <View
                style={[
                  line,
                  {
                    left: nextX,
                    top: Math.min(prevY, nextY),
                    width: 2,
                    height: Math.abs(nextY - prevY),
                  },
                ]}
              />
              <View
                style={[
                  line,
                  {
                    left: nextX - (peak ? 5 : 2),
                    top: nextY - (peak ? 5 : 2),
                    width: peak ? 11 : 5,
                    height: peak ? 11 : 5,
                    borderRadius: peak ? 0 : 3,
                    backgroundColor: peak
                      ? theme.palette.clay
                      : theme.palette.walnut,
                  },
                ]}
              />
            </View>
          );
        })}
    </View>
  );
}
export function RatingChart({
  history,
  days,
  onChange,
  busy,
}: {
  history: Profile["ratingHistory"];
  days: Days;
  onChange: (days: Days) => void;
  busy: boolean;
}) {
  if (history.kind === "notRated") return null;
  const text = copy.ratingHistory;
  const title = text?.title ?? h.eyebrow + " · " + so.rating.label;
  const last = history.kind === "window" ? history.points.at(-1) : null;
  const from = history.kind === "window" ? history.start?.rating : null;
  const summary =
    history.kind === "window" && last && from !== null && from !== undefined
      ? fill(
          text?.summary ??
            h.summary.games + " {games} · {from} → {to} ({change})",
          {
            games: history.games,
            from,
            to: last.after,
            change: signed(last.after - from),
          },
        )
      : "";
  const highLow =
    history.kind === "window" && history.high !== null && history.low !== null
      ? fill(text?.highLow ?? "↑ {high} · ↓ {low}", {
          high: history.high,
          low: history.low,
        })
      : "";
  const peak =
    history.kind === "window"
      ? fill(
          text?.peakCaption ?? "↑ " + so.rating.label + " · {rating} {date}",
          {
            rating: history.peak.rating,
            date:
              history.peak.endedAt === null
                ? ""
                : formatMatchDate(history.peak.endedAt),
          },
        )
      : "";
  return (
    <Card>
      <Heading>{title}</Heading>
      <View style={styles.row}>
        {([7, 30, 90] as const).map((n) => (
          <Button
            key={n}
            selected={days === n}
            label={dayWindowLabel(n)}
            onPress={() => onChange(n)}
          />
        ))}
      </View>
      {busy && <Words>{messages.so.onlineGame.form.busy}</Words>}
      {history.kind === "unavailable" ? (
        <Words>{text?.unavailable ?? so.errorPage.unexpected.title}</Words>
      ) : (
        <>
          {history.games === 0 ? (
            <Words>{text?.empty ?? h.emptyFiltered}</Words>
          ) : (
            <>
              <StepChart
                window={history}
                label={[title, summary, highLow, peak].join(". ")}
              />
              <Words>{summary}</Words>
              <Words>{highLow}</Words>
              {history.start &&
                !history.start.beforeWindow &&
                text?.firstGame && <Words>{text.firstGame}</Words>}
            </>
          )}
          <Words>{peak}</Words>
          {history.points.length < history.games && (
            <Words>
              {fill(text?.listPartial ?? "{shown} / {games}", {
                shown: history.points.length,
                games: history.games,
              })}
            </Words>
          )}
          {history.points
            .slice()
            .reverse()
            .map((p) => (
              <View key={p.matchId}>
                <Words>
                  {formatMatchDate(p.endedAt)} · {h.row.outcome[p.result]} ·{" "}
                  {p.before} → {p.after} · {ratingChange(p.change)}
                </Words>
                {p.peak && history.peak.inWindow && <Words>◆ {peak}</Words>}
                <Nav
                  href={{ pathname: "/match/[id]", params: { id: p.matchId } }}
                  label={h.row.view}
                />
              </View>
            ))}
        </>
      )}
    </Card>
  );
}
export function HeadToHead({ data }: { data: Profile }) {
  const card = data.headToHead;
  if (data.isOwner || card === null) return null;
  const text = copy.headToHead;
  const target = "@" + data.profile.username;
  const title = text
    ? fill(text.title, { username: data.profile.username })
    : matchCopy.pageTitle
        .replace("{a}", matchCopy.youLabel)
        .replace("{b}", target);
  return (
    <Card>
      <Heading>{title}</Heading>
      {"kind" in card ? (
        <Words>{text?.unavailable ?? so.errorPage.unexpected.title}</Words>
      ) : (
        <>
          {text?.privacy && <Words>{text.privacy}</Words>}
          {card.rated.games + card.friendly.games === 0 ? (
            <Words>{text?.empty ?? h.empty.title}</Words>
          ) : (
            (["rated", "friendly"] as const).map((mode) => (
              <View key={mode}>
                <Metric label={h.filters[mode]} value={card[mode].games} />
                <Words>
                  {matchCopy.youLabel} · {h.row.outcome.win}{" "}
                  {card[mode].viewerWins}
                </Words>
                <Words>
                  {target} · {h.row.outcome.win} {card[mode].targetWins}
                </Words>
                <Words>
                  {h.row.outcome.draw} {card[mode].draws}
                </Words>
              </View>
            ))
          )}
          {card.lastMeeting && (
            <>
              <Metric
                label={
                  text?.lastMeeting
                    ? fill(text.lastMeeting, {
                        date: formatMatchDate(card.lastMeeting.endedAt),
                      })
                    : formatMatchDate(card.lastMeeting.endedAt)
                }
                value={[
                  matchCopy.youLabel,
                  h.row.outcome[card.lastMeeting.result],
                  h.filters[card.lastMeeting.rated ? "rated" : "friendly"],
                ].join(" · ")}
              />
              <Nav
                href={{
                  pathname: "/match/[id]",
                  params: { id: card.lastMeeting.matchId },
                }}
                label={h.row.view}
              />
            </>
          )}
          {"kind" in card.rating ? (
            <Words>
              {text?.rating.unavailable ?? so.rating.label + " · —"}
            </Words>
          ) : (
            <>
              <Metric
                label={matchCopy.youLabel + " · " + so.rating.label}
                value={
                  card.rating.viewer +
                  (card.rating.viewerProvisional ? "?" : "")
                }
              />
              <Metric
                label={target + " · " + so.rating.label}
                value={
                  card.rating.target +
                  (card.rating.targetProvisional ? "?" : "")
                }
              />
              <Words>
                {text
                  ? card.rating.difference === 0
                    ? text.rating.equal
                    : fill(
                        text.rating[
                          card.rating.difference > 0 ? "above" : "below"
                        ],
                        { n: Math.abs(card.rating.difference) },
                      )
                  : matchCopy.youLabel +
                    " − " +
                    target +
                    " = " +
                    signed(card.rating.difference)}
              </Words>
            </>
          )}
        </>
      )}
    </Card>
  );
}
