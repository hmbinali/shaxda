import { routeTitles } from "../../src/navigation/titles";
import StubScreen from "../../src/ui/StubScreen";

export default function AiScreen() {
  return <StubScreen title={routeTitles["local/ai"]} lane="L2" />;
}
