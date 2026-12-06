import { Redirect, useLocalSearchParams } from "expo-router";
import { isRoomCode } from "../src/navigation/params";
import { routeTitles } from "../src/navigation/titles";
import StubScreen from "../src/ui/StubScreen";

export default function OnlineScreen() {
  const { room } = useLocalSearchParams<{ room?: string | string[] }>();
  if (room !== undefined && !isRoomCode(room)) {
    return <Redirect href="/online" />;
  }

  return <StubScreen title={routeTitles.online} lane="L3" />;
}
