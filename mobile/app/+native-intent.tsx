// The Android Apple sign-in returns to shaxda://auth?code=… while the system
// browser session is still open. That session reads the code itself, so the
// router ignores the link and the initiating screen stays in place.
const authReturn = /^shaxda:\/\/auth(?:[/?#]|$)/;

export function redirectSystemPath({
  path,
}: {
  path: string;
  initial: boolean;
}) {
  return authReturn.test(path) ? null : path;
}
