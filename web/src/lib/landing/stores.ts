export function mobileLandingEnabled(): boolean {
  return import.meta.env.PUBLIC_MOBILE_LANDING === "true";
}

// Set the numeric Apple ID at the two-store launch gate. The package name
// identifies the Play listing, but cannot identify an App Store listing.
export function releasedStores() {
  const id = import.meta.env.PUBLIC_APP_STORE_ID;
  if (
    !mobileLandingEnabled() ||
    typeof id !== "string" ||
    !/^[1-9]\d*$/.test(id)
  )
    return null;
  return {
    id,
    apple: `https://apps.apple.com/app/id${id}`,
    play: "https://play.google.com/store/apps/details?id=app.shaxda.play",
  };
}
