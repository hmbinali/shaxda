import { routeTitles } from "../../src/navigation/titles";
import StubScreen from "../../src/ui/StubScreen";

export default function LocalScreen() {
  return <StubScreen title={routeTitles["local/index"]} lane="L2" />;
}
