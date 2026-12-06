import { routeTitles } from "../../src/navigation/titles";
import StubScreen from "../../src/ui/StubScreen";

export default function AccountScreen() {
  return <StubScreen title={routeTitles["account/index"]} lane="L4" />;
}
