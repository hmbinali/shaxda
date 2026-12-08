import { siteContent } from "@shaxda/i18n";
import { fireEvent, render } from "@testing-library/svelte";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { findAccounts, signInSocial, social } = vi.hoisted(() => ({
  findAccounts: vi.fn(),
  signInSocial: vi.fn(),
  social: vi.fn(),
}));
vi.mock("$lib/server/auth", () => ({
  getAuth: () => ({
    $context: Promise.resolve({ internalAdapter: { findAccounts } }),
    api: { signInSocial },
  }),
}));
vi.mock("$lib/client/auth", () => ({
  authClient: { signIn: { social } },
}));
vi.mock("$lib/site/metadata", () => ({
  absoluteUrl: (path: string) => `https://shaxda.example${path}`,
  ogImagePath: "/og-image.png",
}));

import { actions, load } from "./+page.server";
import DeletePage from "./+page.svelte";
import { load as loginLoad } from "../../login/+page.server";
import LoginPage from "../../login/+page.svelte";

const origin = "https://shaxda.test";
const copy = siteContent.so.accountDelete;
const login = siteContent.so.pages.login;
const user = { id: "owner", username: "owner", email: "o@example.test" };
let env: Record<string, string | undefined>;

function locals() {
  return {
    user,
    session: { createdAt: new Date(Date.now() - 60 * 60_000) },
  } as unknown as App.Locals;
}
function linked(...providers: string[]) {
  findAccounts.mockResolvedValue(
    providers.map((providerId) => ({ providerId })),
  );
}
async function reauth(provider?: string) {
  const body = new FormData();
  if (provider) body.set("provider", provider);
  const cookies = { set: vi.fn() };
  const event = {
    request: new Request(origin + "/account/delete?/reauth", {
      method: "POST",
      headers: { origin },
      body,
    }),
    platform: { env },
    locals: locals(),
    cookies,
  } as unknown as Parameters<typeof actions.reauth>[0];
  try {
    return { result: await actions.reauth(event), cookies };
  } catch (thrown) {
    return { thrown, cookies };
  }
}

beforeEach(() => {
  vi.clearAllMocks();
  env = {
    AUTH_BASE_URL: origin,
    BETTER_AUTH_SECRET: "local-test-secret-at-least-32-bytes-long",
    APPLE_CLIENT_SECRET: "service-secret",
  };
  signInSocial.mockImplementation(async ({ body }) =>
    Response.json({
      url:
        body.provider === "apple"
          ? "https://appleid.apple.com/auth/authorize?client_id=app.shaxda.play.signin"
          : "https://accounts.google.com/o/oauth2/v2/auth",
    }),
  );
});

describe("/account/delete with Apple", () => {
  it("offers reauthentication only with linked providers and flags Apple accounts", async () => {
    const run = () =>
      load({
        locals: locals(),
        platform: { env },
      } as unknown as Parameters<typeof load>[0]) as Promise<{
        reauthProviders: string[];
        apple: boolean;
      }>;
    linked("apple");
    expect(await run()).toMatchObject({
      reauthProviders: ["apple"],
      apple: true,
    });
    expect(findAccounts).toHaveBeenCalledWith("owner");
    linked("google", "apple");
    expect((await run()).reauthProviders).toEqual(["google", "apple"]);
    linked("google");
    expect(await run()).toMatchObject({
      reauthProviders: ["google"],
      apple: false,
    });
    // Without the Services ID secret Apple cannot run, so it is not offered.
    env.APPLE_CLIENT_SECRET = undefined;
    linked("apple");
    expect(await run()).toMatchObject({
      reauthProviders: ["google"],
      apple: true,
    });
  });

  it("starts Apple reauthentication for an Apple account and refuses a provider it lacks", async () => {
    linked("apple");
    const apple = await reauth("apple");
    expect(apple.thrown).toMatchObject({
      status: 303,
      location: expect.stringMatching(/^https:\/\/appleid\.apple\.com\//),
    });
    expect(signInSocial).toHaveBeenCalledWith(
      expect.objectContaining({
        body: expect.objectContaining({
          provider: "apple",
          callbackURL: "/account/delete",
        }),
      }),
    );
    expect(apple.cookies.set).toHaveBeenCalledWith(
      "shaxda-delete-reauth",
      expect.any(String),
      expect.objectContaining({ path: "/account/delete", httpOnly: true }),
    );

    signInSocial.mockClear();
    expect((await reauth("google")).result).toMatchObject({
      status: 400,
      data: { error: "requestFailed" },
    });
    expect((await reauth("github")).result).toMatchObject({ status: 400 });
    expect(signInSocial).not.toHaveBeenCalled();

    // An older form without the field still means Google.
    linked("google");
    expect((await reauth()).thrown).toMatchObject({ status: 303 });
    expect(signInSocial).toHaveBeenLastCalledWith(
      expect.objectContaining({
        body: expect.objectContaining({ provider: "google" }),
      }),
    );
  });

  it("shows Apple accounts the manual-revoke line and a button per provider", () => {
    const page = render(DeletePage, {
      data: {
        account: null,
        username: "owner",
        dueAt: null,
        now: 0,
        recent: false,
        reauthProviders: ["google", "apple"],
        apple: true,
      },
      form: null,
    });
    expect(page.getByText(copy.appleRevoke)).toBeInTheDocument();
    const buttons = page.getAllByRole("button");
    expect(
      buttons.map((button) => [
        button.textContent?.trim(),
        button.getAttribute("value"),
      ]),
    ).toEqual([
      [copy.reauth, "google"],
      [copy.reauthApple, "apple"],
    ]);
    page.unmount();

    const google = render(DeletePage, {
      data: {
        account: null,
        username: "owner",
        dueAt: 1000,
        now: 0,
        recent: true,
        reauthProviders: ["google"],
        apple: false,
      },
      form: null,
    });
    expect(google.queryByText(copy.appleRevoke)).toBeNull();
  });
});

describe("/login with Apple", () => {
  it("shows Apple only when its client secret is set and signs in with it", async () => {
    const data = (apple: boolean) => ({
      account: null,
      returnTo: "/account/delete",
      apple,
    });
    expect(
      loginLoad({
        locals: { user: null },
        platform: { env },
        url: new URL(origin + "/login?returnTo=/account/delete"),
      } as unknown as Parameters<typeof loginLoad>[0]),
    ).toEqual({ returnTo: "/account/delete", apple: true });
    env.APPLE_CLIENT_SECRET = " ";
    expect(
      loginLoad({
        locals: { user: null },
        platform: { env },
        url: new URL(origin + "/login"),
      } as unknown as Parameters<typeof loginLoad>[0]),
    ).toEqual({ returnTo: "/", apple: false });

    const without = render(LoginPage, { data: data(false) });
    expect(without.queryByRole("button", { name: login.apple })).toBeNull();
    without.unmount();

    social.mockResolvedValue({ error: null });
    const page = render(LoginPage, { data: data(true) });
    const google = page.getByRole("button", { name: login.google });
    await fireEvent.click(page.getByRole("button", { name: login.apple }));
    expect(social).toHaveBeenCalledWith({
      provider: "apple",
      callbackURL: "/login?returnTo=%2Faccount%2Fdelete",
      errorCallbackURL: "/login?returnTo=%2Faccount%2Fdelete",
    });
    expect(
      page.getByRole("button", { name: login.appleLoading }),
    ).toBeDisabled();
    expect(google).toBeDisabled();
  });
});
