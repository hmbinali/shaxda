import {
  GoogleSignin,
  isSuccessResponse,
  isErrorWithCode,
  statusCodes,
} from "@react-native-google-signin/google-signin";
import * as Apple from "expo-apple-authentication";
import * as Crypto from "expo-crypto";
import * as Browser from "expo-web-browser";
import { Platform } from "react-native";
import { z } from "zod";
import {
  AccountError,
  authenticate,
  maestroAccount,
  pkceSchema,
  sendAppleGrant,
  webOrigin,
} from "./session";

const callback = "shaxda://auth";
const urlSafe = (value: string) =>
  value.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
async function randomSecret() {
  const bytes = await Crypto.getRandomBytesAsync(32);
  // Hermes need not provide the browser's btoa. Consume six bits at a time
  // directly from the 32 random bytes, without padding.
  const alphabet =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  let encoded = "";
  let buffer = 0;
  let bits = 0;
  for (const byte of bytes) {
    buffer = (buffer << 8) | byte;
    bits += 8;
    while (bits >= 6) {
      bits -= 6;
      encoded += alphabet[(buffer >> bits) & 63];
    }
    buffer &= (1 << bits) - 1;
  }
  if (bits) encoded += alphabet[buffer << (6 - bits)];
  return encoded;
}

async function googleIdToken() {
  if (maestroAccount) {
    const response = await fetch(webOrigin + "/__maestro/google", {
      method: "POST",
      credentials: "omit",
      redirect: "error",
    });
    if (!response.ok) throw new AccountError("sign-in");
    const { token } = z
      .strictObject({ token: z.string().min(1) })
      .parse(await response.json());
    return token;
  }
  GoogleSignin.configure({
    webClientId:
      "438013044678-4kn2us4pc4t15qdcbrr0fjm915ascm1m.apps.googleusercontent.com",
    iosClientId:
      "438013044678-gmultrfla111mvge1n6jvio1sk3lght3.apps.googleusercontent.com",
  });
  try {
    if (Platform.OS === "android") await GoogleSignin.hasPlayServices();
    const result = await GoogleSignin.signIn();
    if (!isSuccessResponse(result)) return null;
    if (!result.data.idToken) throw new AccountError("sign-in");
    return result.data.idToken;
  } catch (e) {
    if (isErrorWithCode(e) && e.code === statusCodes.SIGN_IN_CANCELLED)
      return null;
    throw new AccountError("sign-in");
  }
}

export function signInWithGoogle(reauthenticate = false) {
  return authenticate(async () => {
    const token = await googleIdToken();
    if (!token) return null;
    return {
      path: "/api/auth/sign-in/social",
      body: { provider: "google", idToken: { token } },
    };
  }, reauthenticate);
}

export async function signInWithApple(reauthenticate = false) {
  const grant: { code?: string | null } = {};
  const signedIn = await authenticate(async () => {
    const secret = await randomSecret();
    if (Platform.OS === "ios") {
      try {
        const nonce = await Crypto.digestStringAsync(
          Crypto.CryptoDigestAlgorithm.SHA256,
          secret,
        );
        const result = await Apple.signInAsync({
          nonce,
          requestedScopes: [Apple.AppleAuthenticationScope.EMAIL],
        });
        if (!result.identityToken) throw new AccountError("sign-in");
        grant.code = result.authorizationCode;
        return {
          path: "/api/auth/sign-in/social",
          body: {
            provider: "apple",
            idToken: { token: result.identityToken, nonce: secret },
          },
        };
      } catch (e) {
        if (
          e &&
          typeof e === "object" &&
          "code" in e &&
          e.code === "ERR_REQUEST_CANCELED"
        )
          return null;
        throw new AccountError("sign-in");
      }
    }
    const challenge = urlSafe(
      await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        secret,
        { encoding: Crypto.CryptoEncoding.BASE64 },
      ),
    );
    const result = await Browser.openAuthSessionAsync(
      webOrigin + "/auth/native/apple?challenge=" + challenge,
      callback,
    );
    if (result.type !== "success") return null;
    const url = new URL(result.url);
    const code = pkceSchema.safeParse(url.searchParams.get("code"));
    if (!code.success || url.href !== callback + "?code=" + code.data)
      throw new AccountError("sign-in");
    return {
      path: "/auth/native/exchange",
      body: { code: code.data, verifier: secret },
    };
  }, reauthenticate);
  // Only iOS has a code; Android's token arrives with the web callback.
  if (signedIn) sendAppleGrant(grant.code);
  return signedIn;
}
