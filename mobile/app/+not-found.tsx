import { siteContent } from "@shaxda/i18n";
import { useRouter } from "expo-router";
import { routeTitles } from "../src/navigation/titles";
import StubScreen from "../src/ui/StubScreen";

// The same words as the website's "page not found".
const { notFound, homeCta } = siteContent.so.errorPage;

/** A link, a player or a match that does not exist ends here. */
export default function NotFoundScreen() {
  const router = useRouter();
  return (
    <StubScreen
      title={routeTitles["+not-found"]}
      message={notFound.description}
      // Back to the tabs that are already under this page, on the Play tab.
      action={{ label: homeCta, onPress: () => router.dismissTo("/") }}
    />
  );
}
