import { useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { WebView } from "react-native-webview";
import { messages } from "@shaxda/i18n";
import { z } from "zod";
import { webOrigin } from "@/net/origins";
import { Action, styles } from "./controls";

const bridge = z.discriminatedUnion("type", [
  z.object({ type: z.literal("token"), token: z.string().min(1).max(4096) }),
  z.object({ type: z.literal("interactive") }),
  z.object({ type: z.literal("error") }),
]);
function widget(key: string) {
  return `<!doctype html><html lang="so"><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><div id="widget"></div><script>
function post(message) { window.ReactNativeWebView.postMessage(JSON.stringify(message)); }
function failed() { post({type:"error"}); }
function loaded() { turnstile.render("#widget", {
  sitekey: ${JSON.stringify(key).replace(/</g, "\\u003c")}, theme: "light", appearance: "interaction-only",
  callback: token => post({type:"token", token}),
  "before-interactive-callback": () => post({type:"interactive"}),
  "error-callback": failed, "expired-callback": failed, "timeout-callback": failed
}); }
</script><script src="https://challenges.cloudflare.com/turnstile/v0/api.js?onload=loaded&amp;render=explicit" async defer onerror="failed()"></script></body></html>`;
}

export function Turnstile({
  siteKey,
  onToken,
  onError,
  onCancel,
}: {
  siteKey: string;
  onToken: (token: string) => void;
  onError: () => void;
  onCancel: () => void;
}) {
  const [interactive, setInteractive] = useState(false);
  const done = useRef(false);
  const source = useMemo(
    () => ({ html: widget(siteKey), baseUrl: webOrigin() }),
    [siteKey],
  );
  function settle(callback: () => void) {
    if (done.current) return;
    done.current = true;
    callback();
  }
  useEffect(() => {
    // A blocked bootstrap script may never call into the bridge.
    const timeout = setTimeout(
      () => settle(onError),
      interactive ? 300000 : 45000,
    );
    return () => clearTimeout(timeout);
  }, [interactive, onError]);
  return (
    <View
      style={interactive ? styles.overlay : hidden}
      pointerEvents={interactive ? "auto" : "none"}
      accessibilityViewIsModal={interactive}
      accessibilityElementsHidden={!interactive}
      importantForAccessibility={interactive ? "yes" : "no-hide-descendants"}
    >
      <View style={interactive ? styles.sheet : hidden}>
        <WebView
          testID="turnstile"
          source={source}
          originWhitelist={["*"]}
          style={interactive ? { flex: 1 } : hidden}
          containerStyle={interactive ? { flex: 0, height: 300 } : hidden}
          allowFileAccess={false}
          javaScriptCanOpenWindowsAutomatically={false}
          sharedCookiesEnabled={false}
          incognito
          onShouldStartLoadWithRequest={({ url }) =>
            url === "about:blank" ||
            url === source.baseUrl ||
            url === source.baseUrl + "/" ||
            url.startsWith("https://challenges.cloudflare.com/")
          }
          onError={() => settle(onError)}
          onMessage={({ nativeEvent }) => {
            if (done.current) return;
            try {
              const result = bridge.parse(JSON.parse(nativeEvent.data));
              if (result.type === "interactive") setInteractive(true);
              else if (result.type === "token")
                settle(() => onToken(result.token));
              else settle(onError);
            } catch {
              settle(onError);
            }
          }}
        />
        {interactive && (
          <Action
            label={messages.so.localGame.tabletop.cancel}
            onPress={() => settle(onCancel)}
          />
        )}
      </View>
    </View>
  );
}
const hidden = StyleSheet.create({
  widget: {
    position: "absolute",
    width: 0,
    height: 0,
    flex: 0,
    overflow: "hidden",
  },
}).widget;
