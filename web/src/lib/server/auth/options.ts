import { bindAppleReturn } from "./native";
import {
  appleBundle,
  appleService,
  openAppleToken,
  sealAppleToken,
} from "./apple";
import { getRequestEvent } from "$app/server";
import * as schema from "@shaxda/db";
import { sveltekitCookies } from "better-auth/svelte-kit";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { drizzle, type AnyD1Database } from "drizzle-orm/d1";
import type { BetterAuthOptions } from "better-auth";
import { bearer } from "better-auth/plugins/bearer";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { symmetricDecrypt } from "better-auth/crypto";

export type AuthEnvironment = {
  DB: AnyD1Database;
  AUTH_BASE_URL: string;
  BETTER_AUTH_SECRET: string;
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET: string;
  GOOGLE_NATIVE_AUDIENCES?: string;
  APPLE_CLIENT_SECRET?: string;
  APPLE_NATIVE_CLIENT_SECRET?: string;
};

export function canonicalAuthOrigin(value: string | undefined): string {
  const candidate = value?.trim();
  if (!candidate) {
    throw new Error("AUTH_BASE_URL is required.");
  }

  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    throw new Error("AUTH_BASE_URL must be an absolute HTTP(S) origin.");
  }

  if (
    (url.protocol !== "http:" && url.protocol !== "https:") ||
    url.username !== "" ||
    url.password !== "" ||
    url.pathname !== "/" ||
    url.search !== "" ||
    url.hash !== ""
  ) {
    throw new Error("AUTH_BASE_URL must be an absolute HTTP(S) origin.");
  }

  return url.origin;
}

function requireSecret(value: string | undefined, name: string): string {
  const secret = value?.trim();
  if (!secret) throw new Error(`${name} is required.`);
  return secret;
}

function pendingName(): string {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return `pending_${[...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("")}`;
}

// The provider supplies Better Auth's required `name`, but Shaxda never stores that
// full name. The create hook replaces it with a non-identifying placeholder;
// username confirmation later updates `name` and `username` together.
export function createAuthOptions(env: AuthEnvironment): BetterAuthOptions {
  const baseURL = canonicalAuthOrigin(env.AUTH_BASE_URL);
  const webCookies = sveltekitCookies(getRequestEvent);

  return {
    baseURL,
    secret: requireSecret(env.BETTER_AUTH_SECRET, "BETTER_AUTH_SECRET"),
    trustedOrigins: (request) =>
      env.APPLE_CLIENT_SECRET &&
      request?.method === "POST" &&
      new URL(request.url).pathname === "/api/auth/callback/apple"
        ? [baseURL, "https://appleid.apple.com"]
        : [baseURL],
    hooks: {
      after: bindAppleReturn,
      before: createAuthMiddleware(async (ctx) => {
        if (
          !ctx.request ||
          !["/sign-in/social", "/sign-out", "/get-session"].includes(ctx.path)
        )
          return;
        const origin = ctx.headers?.get("origin");
        if (origin != null && origin !== baseURL)
          throw new APIError("FORBIDDEN");
        if (
          ctx.path === "/sign-in/social" &&
          ctx.body?.provider === "apple" &&
          ctx.body.idToken &&
          !ctx.body.idToken.nonce
        )
          throw new APIError("BAD_REQUEST");
      }),
    },
    database: drizzleAdapter(drizzle(env.DB), {
      provider: "sqlite",
      schema,
      transaction: false,
    }),
    socialProviders: {
      google: {
        clientId: [
          requireSecret(env.GOOGLE_CLIENT_ID, "GOOGLE_CLIENT_ID"),
          ...(env.GOOGLE_NATIVE_AUDIENCES ?? "")
            .split(",")
            .map((id) => id.trim())
            .filter(Boolean),
        ],
        clientSecret: requireSecret(
          env.GOOGLE_CLIENT_SECRET,
          "GOOGLE_CLIENT_SECRET",
        ),
      },
      ...(env.APPLE_CLIENT_SECRET?.trim()
        ? {
            apple: {
              clientId: appleService,
              appBundleIdentifier: appleBundle,
              audience: [appleService, appleBundle],
              clientSecret: env.APPLE_CLIENT_SECRET.trim(),
            },
          }
        : {}),
    },
    account: {
      encryptOAuthTokens: true,
      updateAccountOnSignIn: false,
      storeStateStrategy: "database",
    },
    user: {
      additionalFields: {
        username: {
          type: "string",
          required: false,
          input: false,
          returned: true,
        },
        usernameChangedAt: {
          type: "date",
          required: false,
          input: false,
          returned: false,
        },
        avatarMode: {
          type: "string",
          required: false,
          defaultValue: "initial",
          input: false,
          returned: true,
        },
        deletionRequestedAt: { type: "date", input: false, returned: false },
        deletionDueAt: { type: "date", input: false, returned: false },
        deletedAt: { type: "date", input: false, returned: false },
      },
    },
    databaseHooks: {
      session: {
        create: {
          before: async (session, ctx) => {
            if (
              ctx?.path !== "/sign-in/social" ||
              !ctx.headers?.has("authorization")
            )
              return;
            // The bearer plugin has verified the original credential and set
            // the signed request cookie before session creation.
            const original = await ctx.getSignedCookie(
              ctx.context.authCookies.sessionToken.name,
              ctx.context.secret,
            );
            const previous =
              original &&
              (await ctx.context.internalAdapter.findSession(original));
            if (!previous || previous.session.expiresAt.getTime() <= Date.now())
              throw new APIError("UNAUTHORIZED");
            if (previous.user.id !== session.userId)
              throw new APIError("FORBIDDEN", {
                code: "differentAccount",
                message: "differentAccount",
              });
          },
        },
      },
      user: {
        create: {
          before: async (user) => ({
            data: { ...user, name: pendingName() },
          }),
        },
        update: {
          before: async (user) => {
            const safe = { ...user };
            for (const field of [
              "name",
              "email",
              "image",
              "username",
              "usernameChangedAt",
              "avatarMode",
              "deletionRequestedAt",
              "deletionDueAt",
              "deletedAt",
            ]) {
              delete safe[field];
            }
            return { data: safe };
          },
        },
      },
      // Every provider token is dropped except an Apple refresh token, kept
      // sealed with its client id for revocation at A3 finalization
      // (auth-flow §2.3). Android's Apple callback supplies one; the iOS
      // grant route writes its own sealed value through `update`.
      account: {
        create: {
          before: async (account, ctx) => ({
            data: {
              ...account,
              ...discardedProviderTokens,
              refreshToken:
                account.providerId === "apple" && ctx?.path === "/callback/:id"
                  ? await resealCallbackToken(
                      env.BETTER_AUTH_SECRET,
                      account.refreshToken,
                    )
                  : null,
            },
          }),
        },
        update: {
          before: async (account) => {
            const { refreshToken, ...dropped } = discardedProviderTokens;
            return {
              data: {
                ...account,
                ...dropped,
                ...("refreshToken" in account
                  ? {
                      refreshToken: (await openAppleToken(
                        env.BETTER_AUTH_SECRET,
                        account.refreshToken,
                      ))
                        ? account.refreshToken
                        : refreshToken,
                    }
                  : {}),
              },
            };
          },
        },
      },
    },
    advanced: {
      useSecureCookies: baseURL.startsWith("https://"),
      // Cloudflare never sets Better Auth's default `x-forwarded-for`, so rate
      // limiting collapses into one shared bucket. `cf-connecting-ip` is a
      // single-value header written by the edge, which Better Auth trusts
      // without a `trustedProxies` list.
      ipAddress: {
        ipAddressHeaders: ["cf-connecting-ip"],
      },
    },
    telemetry: { enabled: false },
    plugins: [
      bearer({ requireSignature: true }),
      {
        ...webCookies,
        hooks: {
          // A rolling session refresh on a bearer API call must not place the
          // session token in the native cookie jar used for deletion reauth.
          after: webCookies.hooks.after.map((hook) => ({
            ...hook,
            matcher: (ctx) =>
              !ctx.headers?.has("authorization") && hook.matcher(),
          })),
        },
      },
    ],
  };
}

// Better Auth hands the hook a token it already encrypted with the same
// secret (`encryptOAuthTokens`).
async function resealCallbackToken(
  secret: string,
  token: string | null | undefined,
): Promise<string | null> {
  if (!token) return null;
  try {
    return await sealAppleToken(
      secret,
      appleService,
      await symmetricDecrypt({ key: secret, data: token }),
    );
  } catch {
    return null;
  }
}

const discardedProviderTokens = {
  accessToken: null,
  refreshToken: null,
  idToken: null,
  accessTokenExpiresAt: null,
  refreshTokenExpiresAt: null,
};
