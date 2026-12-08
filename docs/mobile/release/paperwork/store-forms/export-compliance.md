# Export compliance (encryption)

**Where:**

- **Apple:** App Store Connect asks when each build is submitted for TestFlight or review (**Export Compliance Information**), unless the build's `Info.plist` already answers it.
- **Google:** Play Console has no export form. The developer is responsible for US export rules, and the answer is the same as Apple's.

**Derived from:** `mobile/package.json` and `mobile/app.config.ts` at commit `7cdd0b0`.

## What the app uses

| Use                                               | How                                                                                        | Category                                       |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------ | ---------------------------------------------- |
| HTTPS and WSS to `shaxda.app` and the game Worker | `fetch` and `WebSocket` → iOS URLSession / Android OkHttp, with the operating system's TLS | Encryption provided by the operating system    |
| Google and Apple sign-in                          | Platform SDKs over the OS's TLS                                                            | Authentication                                 |
| Secure Store (Keychain / Keystore)                | `expo-secure-store` → OS keychain APIs                                                     | Operating-system data protection               |
| SHA-256 of the session token as a storage key     | `expo-crypto` → CommonCrypto / Java `MessageDigest`                                        | Hashing, which is not encryption under the EAR |

**Not used:**

- no bundled cryptographic library (OpenSSL, libsodium, react-native-quick-crypto);
- no proprietary or custom encryption;
- no end-to-end encryption;
- no VPN.

## Apple answers

| Question (App Store Connect)                                | Answer                                                                                                    |
| ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| What type of encryption algorithms does your app implement? | **None of the algorithms mentioned above.** The app only uses encryption within Apple's operating system. |
| Is your app going to be available on the French App Store?  | If France is a storefront: the app uses only the OS's encryption, so no French declaration is required.   |

This makes the app exempt and needs no documentation upload or annual self-classification report.

## Recommended engineering change (lead)

Add this to `mobile/app.config.ts` so every build answers the question automatically:

```ts
ios: {
  // ...
  config: { usesNonExemptEncryption: false },
},
```

This writes `ITSAppUsesNonExemptEncryption = NO` to `Info.plist`. It is not set today, so App Store Connect will ask on every upload.

Re-check this answer if an ad SDK, analytics SDK or any library with its own crypto is added.

## If ads ship

The Google Mobile Ads SDK uses the operating system's TLS, so the answer is expected to stay **"None of the algorithms mentioned above"**. Re-check the final SDK's documentation and its bundled frameworks before keeping `usesNonExemptEncryption: false`.
