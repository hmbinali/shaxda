import { routeTitles } from "../src/navigation/titles";
import StubScreen from "../src/ui/StubScreen";

export default function LoginScreen() {
  return <StubScreen title={routeTitles.login} lane="L4" />;
}
