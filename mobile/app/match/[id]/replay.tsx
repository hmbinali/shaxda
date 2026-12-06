import { Redirect, useLocalSearchParams } from "expo-router";
import { isMatchId } from "@/navigation/params";
import { ReplayScreen } from "@/features/records/ReplayScreen";
import { withRecordsSession } from "@/navigation/RecordsSession";
function ReplayRoute() {
  const { id, a } = useLocalSearchParams<{
    id: string | string[];
    a?: string | string[];
  }>();
  if (typeof id !== "string" || !isMatchId(id))
    return <Redirect href="/+not-found" />;
  return <ReplayScreen key={id} id={id} a={a} />;
}

export default withRecordsSession(ReplayRoute);
