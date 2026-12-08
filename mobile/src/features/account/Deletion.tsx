import { useEffect, useState } from "react";
import { accountRequest, type AccountState } from "@/auth/account";
import { signOut } from "@/auth/session";
import { normalizeUsername } from "@shaxda/shared";
import { ProviderButtons } from "./ProviderButtons";
import {
  Bullets,
  Busy,
  Button,
  Checkbox,
  Field,
  Heading,
  Label,
  Notice,
  accountDateTime,
  confirmSignOut,
  copy,
  identityCopy,
  useAction,
} from "./controls";

type Owner = Exclude<AccountState, { status: "signedOut" }>;
type Status = Awaited<ReturnType<typeof accountRequest<"deletionStatus">>>;
export function Deletion({
  owner,
  refresh,
  onRequested,
}: {
  owner: Owner;
  refresh: () => void;
  onRequested: (due: number) => void;
}) {
  const [status, setStatus] = useState<Status>();
  const [failed, setFailed] = useState(false);
  const [confirm, setConfirm] = useState("");
  const [ack, setAck] = useState(false);
  const { busy, error, errorCode, run } = useAction();
  const words = copy.accountDelete;
  useEffect(() => {
    let active = true;
    void accountRequest("deletionStatus").then(
      (value) => {
        if (active) setStatus(value);
      },
      () => {
        if (active) setFailed(true);
      },
    );
    return () => {
      active = false;
    };
  }, []);
  if (failed)
    return (
      <>
        <Notice text={identityCopy.unavailable} />
        <Button label={identityCopy.retry} onPress={refresh} />
      </>
    );
  if (!status) return <Busy />;
  if (status.dueAt !== null) {
    return (
      <>
        <Heading>{words.pendingTitle}</Heading>
        <Label testID="deletion-pending-deadline">
          {words.pendingBody} · {accountDateTime(status.dueAt)}
        </Label>
        <Label testID="deletion-apple-revoke">{words.appleRevoke}</Label>
        {status.now < status.dueAt && errorCode !== "tooLateToCancel" ? (
          <Button
            testID="deletion-cancel"
            label={words.cancel}
            disabled={busy}
            onPress={() =>
              void run(async () => {
                await accountRequest("cancelDeletion");
                refresh();
              })
            }
          />
        ) : (
          <Label>{words.finalizing}</Label>
        )}
        <Notice text={error} />
        <Button
          label={copy.nav.logout}
          disabled={busy}
          onPress={() => confirmSignOut(() => void run(signOut))}
        />
      </>
    );
  }
  if (owner.status === "pendingDeletion")
    return <Button label={identityCopy.retry} onPress={refresh} />;
  if (
    !status.recent ||
    errorCode === "reauth" ||
    errorCode === "differentAccount"
  )
    return (
      <>
        <Heading>{words.title}</Heading>
        <Label>{copy.pages.login.title}</Label>
        <Notice text={error} />
        <ProviderButtons reauthenticate />
      </>
    );
  const username = owner.status === "complete" ? owner.settings.username : null;
  const matches = username
    ? normalizeUsername(confirm) === username
    : owner.status === "incomplete" &&
      confirm.trim().toLowerCase() === owner.email.trim().toLowerCase();
  return (
    <>
      <Heading>{words.title}</Heading>
      <Bullets items={words.effects} />
      {/* Shown to everyone: the app does not know the linked providers, and
          the line is conditional on signing in with Apple (auth-flow §2.3). */}
      <Label testID="deletion-apple-revoke">{words.appleRevoke}</Label>
      <Field
        testID="deletion-confirm"
        label={username ? words.confirmUsername : words.confirmEmail}
        keyboardType={username ? "default" : "email-address"}
        value={confirm}
        onChange={setConfirm}
      />
      <Checkbox
        testID="deletion-acknowledge"
        label={words.acknowledge}
        checked={ack}
        onChange={setAck}
      />
      <Notice text={error} />
      <Button
        testID="deletion-submit"
        label={words.submit}
        disabled={busy || !matches || !ack}
        onPress={() =>
          void run(async () => {
            const result = await accountRequest("requestDeletion", {
              confirm,
              acknowledge: "on",
            });
            onRequested(result.dueAt);
            await signOut();
          })
        }
      />
    </>
  );
}
