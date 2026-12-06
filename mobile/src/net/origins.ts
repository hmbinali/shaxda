// Expo statically replaces direct EXPO_PUBLIC_* accesses in the native bundle.
function origin(configured: string | undefined, fallback: string): string {
  const url = new URL(configured?.trim() || fallback);
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash
  ) {
    throw new Error("invalidOrigin");
  }
  return url.origin;
}

export function webOrigin(configured = process.env.EXPO_PUBLIC_WEB_ORIGIN) {
  return origin(
    configured,
    __DEV__ ? "http://localhost:5173" : "https://shaxda.app",
  );
}

export function gameOrigin(configured = process.env.EXPO_PUBLIC_GAME_ORIGIN) {
  // The game Worker serves /rooms on the same production host.
  return origin(
    configured,
    __DEV__ ? "http://localhost:8787" : "https://shaxda.app",
  );
}

export function gameWsOrigin() {
  return gameOrigin().replace(/^http/, "ws");
}

export function siteOrigin() {
  return origin(process.env.EXPO_PUBLIC_SITE_ORIGIN, webOrigin());
}

export function turnstileSiteKey() {
  return process.env.EXPO_PUBLIC_TURNSTILE_SITE_KEY?.trim() ?? "";
}
