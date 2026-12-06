# Sign-in setup: Google and Apple for the app

The founder creates these in the Google and Apple consoles. Lane L4 needs them;
nothing else does. The app's bundle id and package name are both
`app.shaxda.play`.

**What is secret.** Client IDs, the Team ID, the Services ID and the Key ID
are not secret: they ship inside the app or are shown to users, and can be
pasted into a chat or committed. The Apple `.p8` key file **is** secret. Keep
it in a password manager, never paste it into a chat, and set it yourself as a
Wrangler secret when L4 is deployed.

## Google (about 15 minutes)

Use the Google Cloud project that already holds the website's sign-in client
(`GOOGLE_CLIENT_ID`). The app keeps using that web client: the app asks Google
for an ID token addressed to it, so Better Auth verifies app and web sign-ins
the same way. The iOS and Android clients below only let the app ask.

1. Open <https://console.cloud.google.com/>, pick that project, and go to
   **Google Auth Platform → Clients**.
2. **iOS client.** Click **Create client**, then:
   - Application type: **iOS**. Name: `Shaxda iOS`.
   - Bundle ID: `app.shaxda.play`.
   - Team ID: your Apple Team ID (see Apple step 1). Leave App Store ID empty
     for now.
   - Click **Create**. Copy the **Client ID**. It ends in
     `.apps.googleusercontent.com`.
3. **Android client for development.** Android clients are tied to the
   fingerprint of the key that signs the app. One is needed per signing key.
   - Application type: **Android**. Name: `Shaxda Android (dev)`.
   - Package name: `app.shaxda.play`.
   - SHA-1 fingerprint: I will give you this value from the local debug build.
     You don't need to run anything for it.
   - Click **Create**. Copy the Client ID.
4. **Android client for the store (later).** After the app exists in the Play
   Console, open **Test and release → App integrity → App signing**. Copy the
   SHA-1 of the **app signing key** and create a second Android client,
   `Shaxda Android (Play)`, with that fingerprint. If you upload builds signed
   by EAS, also add a client for the upload key's SHA-1, which `eas credentials`
   shows.
5. Check **Google Auth Platform → Branding**. The app name, logo and the
   `shaxda.app` domain should already be set from the website. Also check
   **Audience**: publishing status must be **In production**, or only test
   users can sign in.

Send me the iOS and Android (dev) client IDs.

## Apple (about 20 minutes)

All of these are at <https://developer.apple.com/account>, under
**Certificates, Identifiers & Profiles**.

1. **Team ID.** It is shown under **Membership details**. It is 10 characters
   long.
2. **App ID.** Go to **Identifiers → +**, choose **App IDs**, then **App**.
   - Description: `Shaxda`.
   - Bundle ID: **Explicit**, `app.shaxda.play`.
   - Under Capabilities, tick **Sign In with Apple**.
   - Click **Continue**, then **Register**.

   This is all the iPhone app needs. On iOS, sign-in is native and the token
   is addressed to the bundle id.

3. **Services ID.** This is needed for Apple sign-in on Android, which goes
   through the website. Go to **Identifiers → +** and choose **Services IDs**.
   - Description: `Shaxda sign-in`.
   - Identifier: `app.shaxda.play.signin`. It must differ from the bundle id.
   - Click **Register**. Then open it, tick **Sign In with Apple**, and click
     **Configure**:
     - Primary App ID: `app.shaxda.play`.
     - Domains and subdomains: `shaxda.app`.
     - Return URLs: `https://shaxda.app/api/auth/callback/apple`.
   - Click **Save**, **Continue**, then **Save**.

   Apple does not accept `localhost` return URLs. L4 tests the Android Apple
   flow against mocks locally and against the preview domain later.

4. **Key.** Go to **Keys → +**.
   - Name: `Shaxda Sign in with Apple`.
   - Tick **Sign in with Apple**, click **Configure**, and pick
     `app.shaxda.play`. Click **Save**, **Continue**, then **Register**.
   - Click **Download**. You can download the `.p8` file **only once**. Store
     it in your password manager. Copy the **Key ID**.

Send me the Team ID, the Services ID and the Key ID. Do not send the `.p8`.

## Store notes for individual accounts

- **App Store.** An individual account shows your personal legal name as the
  seller on the App Store page. To show "Shaxda" as the seller instead, you
  need an organization account, which requires a legal entity and a D-U-N-S
  number. Either way works for launch.
- **Google Play.** Personal developer accounts created after November 2023
  must run a closed test before they can publish to production. The test needs
  a minimum number of testers who stay opted in for 14 days (12 testers when
  this was written). Check the current rule in the Play Console. Plan
  this into the beta: it is the longest fixed wait on the way to launch.

## Values received

None of these are secret.

| Value                               | Value                                                                      |
| ----------------------------------- | -------------------------------------------------------------------------- |
| Apple Team ID                       | `42SV97WV96`                                                               |
| Apple Sign in with Apple key        | Key ID `6W95UYN6FC` (the `.p8` stays with the founder)                     |
| Apple Services ID                   | `app.shaxda.play.signin`                                                   |
| Android debug SHA-1 (dev key)       | `5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25`              |
| Google web client ID                | `438013044678-4kn2us4pc4t15qdcbrr0fjm915ascm1m.apps.googleusercontent.com` |
| Google iOS client ID                | `438013044678-gmultrfla111mvge1n6jvio1sk3lght3.apps.googleusercontent.com` |
| Google Android client ID (dev key)  | `438013044678-va0c01ec9j0ofj2g0brj2ntfv8j68fd1.apps.googleusercontent.com` |
| Google Android client ID (Play key) | Not yet created: add it after the first Play upload                        |

The website still signs in with its older web client. Lane L4 switches it to
the web client above, because Google gives the app ID tokens for that client.
The founder updates `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in
`.dev.vars` and in the Wrangler secrets. Existing accounts keep working,
because Google sends the same `sub` for a user whichever client they sign in
through.

The Android debug SHA-1 is the standard React Native debug key that every
`expo prebuild` project uses. It is public, so its client is for development
only. Store builds get their own client from the Play signing key.
