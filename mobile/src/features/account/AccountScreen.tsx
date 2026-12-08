import { useCallback, useEffect, useRef, useState } from "react";
import { Redirect, router, useFocusEffect } from "expo-router";
import { appAccount } from "@shaxda/i18n/app-account";
import { type AccountState, readAccount } from "@/auth/account";
import { signOut, subscribeSession } from "@/auth/session";
import { AvatarSettings, Register, SettingsForm } from "./ProfileForms";
import { Deletion } from "./Deletion";
import { ProviderButtons } from "./ProviderButtons";
import {
  Busy,
  Button,
  Heading,
  Label,
  Notice,
  Page,
  TextLink,
  accountDateTime,
  confirmSignOut,
  copy,
  identityCopy,
} from "./controls";

type Route = "login" | "register" | "account" | "avatar" | "delete";
export function AccountScreen({
  route,
  onSignedOut,
}: {
  route: Route;
  /**
   * The Adiga tab shows the account page as a view of the tab. A redirect
   * from there would replace the tabs with the sign-in screen and leave no
   * way back, so the tab closes the view itself.
   */
  onSignedOut?: () => void;
}) {
  const [state, setState] = useState<AccountState | "unavailable" | null>(null);
  const reload = useRef<() => void>(() => {});
  const [receipt, setReceipt] = useState<number>();
  const refresh = () => reload.current();
  useFocusEffect(
    useCallback(() => {
      let current = 0;
      function load() {
        const version = ++current;
        setState(null);
        void readAccount().then(
          (value) => {
            if (current === version) setState(value);
          },
          () => {
            if (current === version) setState("unavailable");
          },
        );
      }
      reload.current = load;
      load();
      const unsubscribe = subscribeSession(load);
      return () => {
        current++;
        reload.current = () => {};
        unsubscribe();
        // A blurred screen stays mounted in the navigation stack. Drop its
        // private view and receipt before another owner can return to it.
        setState(null);
        setReceipt(undefined);
      };
    }, []),
  );
  const signedOut =
    state !== null && state !== "unavailable" && state.status === "signedOut";
  const leave = signedOut && receipt === undefined ? onSignedOut : undefined;
  useEffect(() => leave?.(), [leave]);
  if (receipt !== undefined)
    return (
      <Page>
        <Heading>{copy.accountDelete.pendingTitle}</Heading>
        <Label testID="deletion-receipt-deadline">
          {copy.accountDelete.pendingBody} · {accountDateTime(receipt)}
        </Label>
        <Label testID="deletion-apple-revoke">
          {copy.accountDelete.appleRevoke}
        </Label>
        <Button
          testID="deletion-sign-in-again"
          label={copy.nav.login}
          onPress={() => {
            setReceipt(undefined);
            router.replace("/login");
          }}
        />
      </Page>
    );
  if (state === null)
    return (
      <Page>
        <Busy />
      </Page>
    );
  if (state === "unavailable")
    return (
      <Page>
        <Notice text={identityCopy.unavailable} />
        <Button label={identityCopy.retry} onPress={refresh} />
        <Button
          label={copy.nav.logout}
          onPress={() => confirmSignOut(() => void signOut().catch(refresh))}
        />
        <TextLink
          label={identityCopy.continueAsGuest}
          onPress={() => router.replace("/")}
        />
      </Page>
    );
  if (state.status === "signedOut") {
    if (onSignedOut)
      return (
        <Page>
          <Busy />
        </Page>
      );
    if (route !== "login") return <Redirect href="/login" />;
    return (
      <Page>
        <Heading>{copy.pages.login.title}</Heading>
        <Label testID="login-benefits">{appAccount.loginBenefits}</Label>
        <ProviderButtons />
        <TextLink
          testID="login-guest"
          label={identityCopy.continueAsGuest}
          onPress={() => router.replace("/")}
        />
      </Page>
    );
  }
  if (route === "delete")
    return (
      <Page>
        <Deletion owner={state} refresh={refresh} onRequested={setReceipt} />
      </Page>
    );
  if (state.status === "pendingDeletion")
    return <Redirect href="/account/delete" />;
  if (state.status === "incomplete")
    return route === "register" ? (
      <Page>
        <Register me={state} refresh={refresh} />
      </Page>
    ) : (
      <Redirect href="/register" />
    );
  if (route === "avatar")
    return (
      <Page>
        <AvatarSettings settings={state.settings} />
      </Page>
    );
  return route === "account" ? (
    <Page>
      <SettingsForm settings={state.settings} refresh={refresh} />
    </Page>
  ) : (
    <Redirect href="/account" />
  );
}
