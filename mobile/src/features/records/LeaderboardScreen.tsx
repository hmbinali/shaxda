// TODO(translation-review): Review composed Somali labels with the shared records copy.
import { leaderboard as copy } from "@shaxda/i18n/records";
import { useCallback, useState } from "react";
import {
  active,
  leaderboard,
  standing,
  type Ranking,
  type Standing,
} from "./client";
import { useRecords, useResource } from "./resource";
import {
  Button,
  formatMatchDateTime,
  Card,
  Heading,
  IdentityRow,
  Metric,
  Nav,
  Page,
  ReadView,
  Words,
  historyCopy as h,
  so,
} from "./ui";

type Row = Ranking["rows"][number];
export function Form({ form }: { form: Row["form"] }) {
  if (!form.length) return null;
  return (
    <Metric
      label={copy.form.label}
      value={form.map((r) => h.row.outcome[r]).join(" · ")}
    />
  );
}
export function RecordCounts({
  record,
}: {
  record: Pick<Row, "wins" | "losses" | "draws" | "streak" | "form">;
}) {
  return (
    <>
      <Words>
        {[
          h.row.outcome.win + " " + record.wins,
          h.row.outcome.loss + " " + record.losses,
          h.row.outcome.draw + " " + record.draws,
        ].join(" · ")}
      </Words>
      {record.streak && (
        <Metric
          label={h.summary.streak}
          value={h.streak[record.streak.kind].replace(
            "{n}",
            String(record.streak.length),
          )}
        />
      )}
      <Form form={record.form} />
    </>
  );
}
function RankedPlayer({ row }: { row: Row }) {
  return (
    <Card>
      <IdentityRow profile={row} />
      <Metric label={copy.columns.rank} value={"#" + row.rank} />
      <Metric label={so.rating.label} value={row.rating} />
      {row.title && <Words>{so.progression.title[row.title]}</Words>}
      <Metric label={copy.columns.games} value={row.ratedGames} />
      <RecordCounts record={row} />
    </Card>
  );
}
function PersonalStanding({ data }: { data: Standing }) {
  if (data.status === "signedOut")
    return (
      <Card>
        <Words>{copy.me.signedOut}</Words>
        <Nav
          href={data.account ? "/account/delete" : "/login"}
          label={
            data.account ? so.topBar.pendingDeletion : so.pages.login.title
          }
        />
      </Card>
    );
  if (data.status === "incomplete")
    return <Nav href="/register" label={copy.me.incomplete} />;
  const me = data.standing;
  const updated = copy.updatedAt.replace(
    "{time}",
    formatMatchDateTime(data.asOf),
  );
  if (me.kind === "ranked")
    return (
      <>
        <Words>{copy.me.rank.replace("{rank}", String(me.rank))}</Words>
        <Words>{updated}</Words>
        {data.maintenance && <Words>{copy.maintenance}</Words>}
        <Heading>{copy.me.around}</Heading>
        {[...me.above, me.row, ...me.below].map((row) => (
          <RankedPlayer key={row.rank} row={row} />
        ))}
      </>
    );
  return (
    <Card>
      <Words>{updated}</Words>
      {data.maintenance && <Words>{copy.maintenance}</Words>}
      <Words>{copy.me.unranked}</Words>
      <Metric
        label={so.rating.label}
        value={
          me.rating === null
            ? copy.me.notRated
            : me.rating +
              (me.provisional ? "? · " + copy.me.provisionalLabel : "")
        }
      />
      <Metric label={copy.columns.games} value={me.ratedGames} />
      {me.reasons.map((key) => (
        <Words key={key}>
          {copy.me.reasons[key].replace(
            "{remaining}",
            String(Math.max(0, 10 - me.ratedGames)),
          )}
        </Words>
      ))}
    </Card>
  );
}
export default function LeaderboardScreen() {
  const read = useRecords();
  const [cursor, setCursor] = useState<string>();
  const list = useResource(
    useCallback(() => read(leaderboard, { query: { cursor } }), [read, cursor]),
  );
  const me = useResource(useCallback(() => read(standing), [read]));
  const week = useResource(useCallback(() => read(active), [read]));
  return (
    <Page>
      <Heading>{so.progression.tabs.rank}</Heading>
      <Words>{copy.intro}</Words>
      <ReadView resource={list.value} retry={list.retry}>
        {(page) => (
          <>
            <Words>
              {copy.updatedAt.replace("{time}", formatMatchDateTime(page.asOf))}
            </Words>
            {page.maintenance && <Words>{copy.maintenance}</Words>}
            {!page.rows.length && !cursor && (
              <Card>
                <Heading>{copy.empty.title}</Heading>
                <Words>{copy.empty.body}</Words>
              </Card>
            )}
            {cursor && !page.nextCursor && <Words>{copy.endOfList}</Words>}
            {page.rows.map((row) => (
              <RankedPlayer key={row.rank} row={row} />
            ))}
            {page.nextCursor && (
              <Button
                testID="next-ranked-page"
                label={copy.next}
                onPress={() => setCursor(page.nextCursor ?? undefined)}
              />
            )}
          </>
        )}
      </ReadView>
      {cursor && (
        <Button label={copy.backToTop} onPress={() => setCursor(undefined)} />
      )}
      <Heading>{copy.me.title}</Heading>
      <ReadView
        resource={me.value}
        retry={me.retry}
        loadingLabel={copy.me.loading}
        errorLabel={copy.me.error}
      >
        {(data) => <PersonalStanding data={data} />}
      </ReadView>
      <Heading>{copy.active.title}</Heading>
      <Words>{copy.active.note}</Words>
      <ReadView resource={week.value} retry={week.retry}>
        {(data) => (
          <>
            {data.maintenance && <Words>{copy.maintenance}</Words>}
            {!data.rows.length && <Words>{so.adminStats.unrecorded}</Words>}
            {data.rows.map((row) => (
              <Card key={row.username}>
                <IdentityRow profile={row} />
                <Words>
                  {copy.active.games.replace("{n}", String(row.games))}
                </Words>
              </Card>
            ))}
          </>
        )}
      </ReadView>
    </Page>
  );
}
