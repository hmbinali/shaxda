# Building and submitting the Shaxda app

This guide is for the founder. It covers turning `mobile/` into store builds
and sending them to the App Store and Google Play. Every value below is
public: a bundle id, a public site key, or a URL. The Apple `.p8` key, the
Google service-account key and the Android upload keystore are the only
secrets. Keep them out of chats and out of git.

The app is `app.shaxda.play` on both stores. Its version is `1.0.0`. It is set
in `mobile/app.config.ts` and kept equal to `mobile/package.json`, and a test
checks that the two match. EAS stores the iOS build number and the Android
version code, and raises each one on every production build. You never edit
them by hand. The first build's number may be 1 or 2, depending on how EAS
seeds its remote counter. Both stores only require each upload to be higher
than the last. To pin it, run `eas build:version:set` before the first build.

## 1. Build profiles (`mobile/eas.json`)

| Profile       | What it builds                                                                   | Who it is for                         |
| ------------- | -------------------------------------------------------------------------------- | ------------------------------------- |
| `development` | Dev client (Debug). It loads JavaScript from Metro on your computer.             | Developers                            |
| `preview`     | Release build, installed directly: an APK on Android and an ad hoc build on iOS. | Your own phones, before a store build |
| `production`  | Release build for the stores: an AAB on Android and an App Store build on iOS.   | TestFlight, Play testing, the stores  |

`preview` and `production` are release builds: no dev menu, no Metro, and
JavaScript bundled into the app. They refuse to build unless the EAS
environment variables in section 2 exist. `mobile/app.config.ts` checks them
and stops the build with a message naming whatever is missing.

## 2. EAS environment variables to create

The repository never stores these values, not even the public Turnstile site
key, so EAS supplies them at build time. Create them once in the Expo
dashboard (**Project → Environment variables**) or with the commands below.
Use **plain text** visibility: every value is public and ends up inside the
app.

**production** environment:

| Name                             | Value                                                                                           |
| -------------------------------- | ----------------------------------------------------------------------------------------------- |
| `EXPO_PUBLIC_WEB_ORIGIN`         | `https://shaxda.app`                                                                            |
| `EXPO_PUBLIC_GAME_ORIGIN`        | `https://shaxda.app` (the game Worker serves `/rooms` on the same host)                         |
| `EXPO_PUBLIC_TURNSTILE_SITE_KEY` | The website's production Turnstile **site** key (`PUBLIC_TURNSTILE_SITE_KEY`), never the secret |
| `EXPO_PUBLIC_SITE_ORIGIN`        | Optional. Leave it unset; it defaults to the web origin.                                        |

**preview** environment: the same names, pointing at the preview Workers.

| Name                             | Value                                                                                                  |
| -------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `EXPO_PUBLIC_WEB_ORIGIN`         | `https://shaxda-web-preview.shaxda.workers.dev`                                                        |
| `EXPO_PUBLIC_GAME_ORIGIN`        | `https://shaxda-worker-preview.shaxda.workers.dev`                                                     |
| `EXPO_PUBLIC_TURNSTILE_SITE_KEY` | The preview site key. Cloudflare's always-passing test key `1x00000000000000000000AA` is allowed here. |

The guard enforces these rules:

- Origins must be bare `https://` origins, with no trailing slash or path.
  The app compares them exactly, and a slash would crash it at launch.
- A production build refuses Cloudflare's test site keys.
- A production build refuses `EXPO_PUBLIC_MAESTRO_ACCOUNT`.
- A production build refuses `EXPO_PUBLIC_FEEL_PROBES`. A preview build may
  set it to `1` to keep the board's frame probes for profiling.

The Turnstile widget runs in a web view whose page origin is
`EXPO_PUBLIC_WEB_ORIGIN`. The production key therefore works as long as
`shaxda.app` is an allowed hostname on that widget, which it already is for
the website.

With the CLI, from `mobile/`, run one command per variable and environment:

```bash
eas env:create --environment production --name EXPO_PUBLIC_WEB_ORIGIN --value https://shaxda.app --visibility plaintext
```

```bash
eas env:create --environment production --name EXPO_PUBLIC_GAME_ORIGIN --value https://shaxda.app --visibility plaintext
```

```bash
eas env:create --environment production --name EXPO_PUBLIC_TURNSTILE_SITE_KEY --value <production-site-key> --visibility plaintext
```

Repeat with `--environment preview` and the preview values. Check what EAS
holds with:

```bash
eas env:list --environment production
```

## 3. Which build route

There are two ways to make signed store builds.

### A. EAS cloud builds with EAS-managed credentials (recommended)

`eas build` uploads the project to Expo's build servers, which build it on
macOS and Linux machines and sign it.

- **iOS.** On the first build, EAS asks you to sign in to your Apple
  developer account. It then creates the distribution certificate and the App
  Store provisioning profile and stores them for you. You need no Xcode
  signing setup.
- **Android.** On the first build, EAS generates an **upload keystore** and
  stores it. Google Play then re-signs every release with its own **app
  signing key** (Play App Signing, required for new apps). The keystore EAS
  keeps is only the upload key: if it is ever lost, Google can reset it.
- **Cost.** The free Expo plan includes a small monthly number of cloud
  builds, and they queue behind paid builds. Check the current allowance at
  <https://expo.dev/pricing>. Launch needs about four builds: one preview and
  one production build per platform.

Why this is the recommended route: no signing material lives on your Mac, it
works the same from any computer, and `eas submit` reuses the same
credentials.

### B. Local signing

You build on your own Mac with your own keys, either with
`eas build --local` or with Xcode and Gradle directly.

- **iOS.** Xcode needs your Apple account signed in. Then **Product →
  Archive** for the `Release` configuration, followed by **Distribute App →
  App Store Connect**.
- **Android.** Create an upload keystore once
  (`keytool -genkeypair -v -storetype JKS -keystore shaxda-upload.jks -alias shaxda -keyalg RSA -keysize 2048 -validity 10000`).
  Keep it and its passwords in your password manager. Then point
  `android/app/build.gradle`'s release `signingConfig` at it. The prebuilt
  project signs release builds with the public **debug** key, which is only
  for local tests: Play rejects it.
- **The catch.** `android/` and `ios/` are generated by `expo prebuild` and
  are not in git. Any signing edit has to be redone after each prebuild,
  unless it is turned into a config plugin.

Use route B only if you cannot use EAS cloud builds.

## 4. Commands (route A)

Run all of these from `mobile/` on your own computer. Install the CLI with
`npm install -g eas-cli`, then sign in once with `eas login`. The project is
already linked: its EAS project id is in `app.config.ts`.

Preview builds, to install on your own phones:

```bash
eas build --profile preview --platform android
```

```bash
eas build --profile preview --platform ios
```

An iOS preview build only installs on devices registered to your Apple team.
Run `eas device:create` first and open the link it gives you on each iPhone.

Production builds:

```bash
eas build --profile production --platform all
```

### Submitting

**App Store.** First create the app record in App Store Connect: **Apps → + →
New App**, choose platform iOS, bundle id `app.shaxda.play`, SKU `shaxda`.
Then run:

```bash
eas submit --profile production --platform ios --latest
```

The first time, `eas submit` asks you to sign in to Apple, or offers to create
an App Store Connect API key, which it stores for you. The build lands in
TestFlight after Apple finishes processing it, usually within about 30
minutes.

**Google Play.**

1. Create the app in the Play Console (**Create app**, free game, default
   language Somali if the Console offers it).
2. **The first AAB must be uploaded by hand**, because Google's API cannot
   create the first release of a new app. Download the production `.aab` from
   the build page that `eas build` prints. In the Play Console, open **Test
   and release → Testing → Internal testing → Create new release** and upload
   it. This step also turns on Play App Signing.
3. For later uploads, create a Google Cloud service account with access to the
   app (**Play Console → Users and permissions**, invite the service account
   email as a release manager). Download its JSON key. Expo explains this at
   <https://docs.expo.dev/submit/android/>. Upload the key to EAS when
   `eas submit` asks for it, or under **Credentials** in the Expo dashboard.
   Then run:

```bash
eas submit --profile production --platform android --latest
```

`eas.json` sends Android uploads to the **internal** track as a **draft**
release, which a new app that is not yet published requires. Promote the
release in the Play Console.

Personal Play developer accounts must run a closed test with enough opted-in
testers for 14 days before production (see `docs/mobile/sign-in-setup.md`,
"Store notes"). Start it as soon as the first internal build works.

## 5. The Play app-signing fingerprints (after the first upload)

Google re-signs the app with its own key, so two features need that key's
fingerprints:

- Google sign-in (an Android OAuth client per signing key);
- Android App Links (`/.well-known/assetlinks.json` on `shaxda.app`).

After the first AAB is uploaded:

1. In the Play Console, open **Test and release → App integrity → App
   signing** (in older layouts: **Setup → App integrity**).
2. Under **App signing key certificate**, copy the **SHA-256** and **SHA-1**
   fingerprints. The **Upload key certificate** section on the same page
   shows the fingerprints of the EAS upload key. You can also see those with
   `eas credentials --platform android`.
3. **Google sign-in.** In Google Cloud (**Google Auth Platform → Clients**),
   create an Android client named `Shaxda Android (Play)` with package
   `app.shaxda.play` and the app-signing **SHA-1**. This is step 4 in
   `docs/mobile/sign-in-setup.md`. No code changes: the app keeps asking for
   tokens with the web client id.
4. **App Links.** Set the website's build variable
   `PUBLIC_ANDROID_APP_LINKS_SHA256` to the app-signing **SHA-256**. If you
   also want builds signed with the upload key, such as preview APKs, to
   verify, add the upload key's SHA-256 after a comma. Then redeploy the
   website. `web/src/routes/.well-known/assetlinks.json/+server.ts` serves
   these values.
5. Send the SHA-1 and SHA-256 to the lead, who records them in the "Values
   received" table of `sign-in-setup.md`.

## 6. Adding ads later

The app ships without ads, ad SDKs or ad permissions. When ads are approved,
add the SDK's config plugin to `plugins` in `mobile/app.config.ts`. That
plugin adds Android's `com.google.android.gms.permission.AD_ID`, so leave it
out of `android.blockedPermissions`. Then update the iOS privacy manifest
entries the SDK documents, Play's **Ads** and **Data safety** declarations,
and Apple's App Privacy answers.

## 7. What was checked locally (2026-12-08)

These checks ran on local release builds signed with the public debug key,
which are for testing only and not for the stores. Android used
`./gradlew bundleRelease assembleRelease`; iOS used an Xcode `Release`
build for the simulator. Neither build had the EAS variables, so neither
could create online rooms.

**Store forms**

- **Encryption.** `ios.config.usesNonExemptEncryption` is `false`, and
  `app.config.test.ts` asserts it. The built app's `Info.plist` has
  `ITSAppUsesNonExemptEncryption` set to false, so App Store Connect does
  not ask the export-compliance question for each build.
- **No advertising ID.** The merged release manifest and the AAB's
  `base/manifest/AndroidManifest.xml` contain no
  `com.google.android.gms.permission.AD_ID`. None of the libraries adds it,
  so it does not need blocking yet. The release app requests three
  permissions:
  - `INTERNET`;
  - `ACCESS_NETWORK_STATE`;
  - `VIBRATE`, for haptics.

  It also declares the app-private `DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`
  that AndroidX adds. `android.blockedPermissions` removes five others:
  `SYSTEM_ALERT_WINDOW`, `READ_EXTERNAL_STORAGE`,
  `WRITE_EXTERNAL_STORAGE`, and the `USE_BIOMETRIC` and `USE_FINGERPRINT`
  permissions that `expo-secure-store` adds. The app never uses biometrics.

- **No dev client in release builds.**
  - **iOS.** The source `Info.plist` keeps the dev launcher's
    `NSLocalNetworkUsageDescription` and `NSBonjourServices` (`_expo._tcp`)
    for dev clients. The `expo-dev-launcher` build phase strips both from
    non-Debug builds, and the built Release app has neither key, nor
    `NSFaceIDUsageDescription`. The Release binary has no dev-launcher
    controller: only the empty `EXDevMenuInterface` protocols are linked.
  - **Android.** The release build opens straight into the app. The menu key,
    which opens the React Native dev menu in debug builds, does nothing.

**Native config.** `PrivacyInfo.xcprivacy` declares the four required-reason
API types with the reasons every bundled pod declares:

- UserDefaults;
- FileTimestamp;
- SystemBootTime;
- DiskSpace.

The version is `1.0.0`. The local Android build used `versionCode 1`; EAS
sets the real value. The launch screen is the corner mark on Paper
(`#FBF8F2`) on both platforms.

**On a device.**

- **Android** ran on an emulator: a cold start with the splash, then in
  airplane mode a two-player game on one phone, a computer game where the
  computer answered, and a lesson.
- **iOS** ran on a simulator: a cold start, a two-player game on one phone, a
  computer game and a lesson.

Neither showed a dev menu or tried to reach Metro.

**Not checked locally.**

- Builds signed for the stores.
- Online play against the production backend.
- Google and Apple sign-in, which need the store signing keys.
- Real phones.

Check these on the first EAS preview builds.
