import { generateKeyPairSync, randomUUID, sign } from "node:crypto";

// A new issuer and one synthetic Google account per local device run.
export function createGoogleFixture() {
  const { privateKey, publicKey } = generateKeyPairSync("rsa", {
    modulusLength: 2048,
  });
  const kid = randomUUID();
  const sub = randomUUID();
  const header = Buffer.from(JSON.stringify({ alg: "RS256", kid })).toString(
    "base64url",
  );
  return {
    jwks: {
      keys: [{ ...publicKey.export({ format: "jwk" }), alg: "RS256", kid }],
    },
    idToken() {
      const now = Math.floor(Date.now() / 1000);
      const claims = {
        iss: "https://accounts.google.com",
        aud: "shaxda-e2e-google-client",
        sub,
        email: sub + "@example.invalid",
        email_verified: true,
        name: "Fixture",
        iat: now,
        exp: now + 60,
      };
      const payload = Buffer.from(JSON.stringify(claims)).toString("base64url");
      const input = header + "." + payload;
      return (
        input +
        "." +
        sign("sha256", Buffer.from(input), privateKey).toString("base64url")
      );
    },
  };
}
