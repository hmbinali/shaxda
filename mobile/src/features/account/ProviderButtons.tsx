import { signInWithApple, signInWithGoogle } from "@/auth/providers";
import { Button, Notice, copy, useAction } from "./controls";

export function ProviderButtons({
  reauthenticate = false,
}: {
  reauthenticate?: boolean;
}) {
  const { busy, error, run } = useAction();
  const login = copy.pages.login;
  const appleLabel =
    "apple" in login && typeof login.apple === "string" ? login.apple : "Apple"; // TODO(translation-review)
  return (
    <>
      <Button
        label={copy.pages.login.google}
        disabled={busy}
        onPress={() => void run(() => signInWithGoogle(reauthenticate))}
      />
      {/* TODO(translation-review): use the shared Apple button label once available. */}
      <Button
        label={appleLabel}
        disabled={busy}
        onPress={() => void run(() => signInWithApple(reauthenticate))}
      />
      <Notice text={error} />
    </>
  );
}
