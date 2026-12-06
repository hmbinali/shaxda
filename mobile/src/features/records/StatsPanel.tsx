// TODO(translation-review): Review composed Somali labels with the shared records copy.
import { matchStats as copy } from "@shaxda/i18n/records";
import { Text, View } from "react-native";
import type { Match } from "./client";
import { Card, Heading, Words, nameOf, seats, styles } from "./ui";

export function StatsPanel({ data }: { data: Match }) {
  if (data.stats.kind === "unavailable")
    return <Words>{copy.unavailable}</Words>;
  const { seats: counts } = data.stats;
  const rows = ["captures", "jare", "repeatedJare", "movementTurns"] as const;
  const winner = data.match.winnerSeat;
  return (
    <Card>
      <Heading>{copy.heading}</Heading>
      <View style={styles.row}>
        <View style={{ flex: 1.4 }} />
        {seats.map((s) => (
          <Text key={s} style={[styles.label, { flex: 1 }]}>
            {s} · {nameOf(data.players[s].participant)}
            {s === winner && counts[s].comeback
              ? "\n" + copy.comebackBadge
              : ""}
          </Text>
        ))}
      </View>
      {rows.map((key) => (
        <View
          key={key}
          accessible
          accessibilityLabel={[
            copy[key],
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
          <Text style={[styles.body, { flex: 1.4 }]}>{copy[key]}</Text>
          {seats.map((s) => (
            <Text key={s} style={[styles.value, { flex: 1 }]}>
              {counts[s][key]}
            </Text>
          ))}
        </View>
      ))}
      {winner && counts[winner].comeback && <Words>{copy.comebackHelp}</Words>}
    </Card>
  );
}
