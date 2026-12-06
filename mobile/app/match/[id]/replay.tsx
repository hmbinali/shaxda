import { Redirect, useLocalSearchParams } from "expo-router";
import { isMatchId } from "../../../src/navigation/params";
import { routeTitles } from "../../../src/navigation/titles";
import StubScreen from "../../../src/ui/StubScreen";

export default function ReplayScreen() {
  const { id } = useLocalSearchParams<{ id: string | string[] }>();
  if (!isMatchId(id)) {
    return <Redirect href="/+not-found" />;
  }

  return <StubScreen title={routeTitles["match/[id]/replay"]} lane="L6" />;
}
