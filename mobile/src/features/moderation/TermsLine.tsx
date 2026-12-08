// Play's UGC policy: the terms are agreed before a name is chosen
// (docs/mobile/release/ugc-safety.md §6.5). Plain on purpose.
import * as Browser from "expo-web-browser";
import { Text } from "react-native";
import { appLegalCopy, siteContent } from "@shaxda/i18n";
import { moderation as copy } from "@shaxda/i18n/moderation";
import { siteOrigin } from "@/net/origins";
import { theme } from "@/theme";

export function acceptableUseUrl() {
  return siteOrigin() + siteContent.so.pages.legal.path + "#isticmaal-fiican";
}

export function TermsLine() {
  return (
    <Text style={{ ...theme.typography.caption, color: theme.colors.text }}>
      {copy.consent}{" "}
      <Text
        testID="terms-line-link"
        accessibilityRole="link"
        accessibilityHint={appLegalCopy.opensInBrowser}
        style={{ textDecorationLine: "underline" }}
        onPress={() => void Browser.openBrowserAsync(acceptableUseUrl())}
      >
        {copy.consentLink}
      </Text>
    </Text>
  );
}
