// TODO(translation-review): Review composed Somali labels with the shared records copy.
import { messages } from "@shaxda/i18n";
import { Text, View } from "react-native";
import type { Match } from "./client";
import {
  Card,
  comebackLabel,
  Heading,
  Words,
  gameCopy,
  matchCopy,
  nameOf,
  seats,
  so,
  styles,
} from "./ui";

// H4 §7 supplies these shared labels when the integrator lands the copy.
type StatsCopy = Partial<
  Record<
    | "heading"
    | "comebackBadge"
    | "comebackHelp"
    | "unavailable"
    | "movementTurns"
    | "jare"
    | "captures"
    | "repeatedJare",
    string
  >
>;
const copy = (messages.so as typeof messages.so & { matchStats?: StatsCopy })
  .matchStats;
export function StatsPanel({ data }: { data: Match }) {
  if (data.stats.kind === "unavailable")
    return <Words>{copy?.unavailable ?? so.adminStats.unrecorded}</Words>;
  const { seats: counts } = data.stats;
  const rows = [
    [copy?.captures ?? matchCopy.details.captures, "captures"],
    [
      copy?.jare ??
        so.pages.learn.sections.find((section) => section.id === "jare")!
          .navLabel,
      "jare",
    ],
    [
      copy?.repeatedJare ?? messages.so.boardGallery.fixtureLabels.repeatedJare,
      "repeatedJare",
    ],
    [copy?.movementTurns ?? gameCopy.phases.movement, "movementTurns"],
  ] as const;
  const winner = data.match.winnerSeat;
  return (
    <Card>
      <Heading>{copy?.heading ?? matchCopy.details.heading}</Heading>
      <View style={styles.row}>
        <View style={{ flex: 1.4 }} />
        {seats.map((s) => (
          <Text key={s} style={[styles.label, { flex: 1 }]}>
            {s} · {nameOf(data.players[s].participant)}
            {s === winner && counts[s].comeback
              ? "\n" +
                (copy?.comebackBadge ?? comebackLabel(s, s === "A" ? "B" : "A"))
              : ""}
          </Text>
        ))}
      </View>
      {rows.map(([label, key]) => (
        <View
          key={key}
          accessible
          accessibilityLabel={[
            label,
            ...seats.map(
              (s) =>
                s +
                " " +
                nameOf(data.players[s].participant) +
                " " +
                counts[s][key],
            ),
          ].join(" · ")}
          style={styles.row}
        >
          <Text style={[styles.body, { flex: 1.4 }]}>{label}</Text>
          {seats.map((s) => (
            <Text key={s} style={[styles.value, { flex: 1 }]}>
              {counts[s][key]}
            </Text>
          ))}
        </View>
      ))}
      {winner && counts[winner].comeback && copy?.comebackHelp && (
        <Words>{copy.comebackHelp}</Words>
      )}
    </Card>
  );
}
