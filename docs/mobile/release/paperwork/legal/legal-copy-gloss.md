<!-- Generated from packages/i18n/src/content/legal.so.ts. Regenerate after the copy changes. -->

# /legal copy with an English gloss

This is the Somali text of `https://shaxda.app/legal` as it is at commit `undefined`, with an English gloss under each paragraph. The page is both the privacy policy and the terms of use. It is the Privacy Policy URL in both store listings, and its `#tirtirid` block is the public account-deletion page Google Play asks for.

- **Somali source:** `packages/i18n/src/content/legal.so.ts`. The deletion block at the top of the page is written directly in `web/src/routes/legal/+page.svelte`; it is glossed at the end.
- **The gloss is a close working translation for the legal reviewer, not an authorised English version.** The site stays Somali-only. When the reviewer wants a change, they mark the English. The Somali is then rewritten and checked again by the Somali reviewer.
- **Reviewer notes** after a section compare the copy with what the app and backend actually do (see `data-collection-summary.md`). They are the open questions for the legal reviewer.
- The five placeholder tokens in the runbook blocker are already gone from the source: the operator is named as Shaxda Game PLC and the contact is hi@shaxda.app. The governing-law and brand-licence placeholders were removed instead of being filled in (see sections 13 and 16).

## The main gap: the policy describes the website, not the app

The app is what goes to the stores, but the copy was written for the browser game. Apple (guideline 5.1.1) and Google (User Data policy) both expect the linked policy to describe the app's own data handling. The legal reviewer should treat these as blockers:

1. **Apple sign-in is not mentioned.** Every sign-in passage says Google only. The iOS app offers Sign in with Apple, which can share a private-relay email. On Android, Apple sign-in goes through a browser and Apple may send the name, which the server throws away.
2. **App storage is described as browser storage:** cookies, the browser cache and the PWA install prompt. The app instead keeps a bearer session token and a random guest id in the iOS Keychain or Android Keystore (Secure Store). It also keeps the local game, lesson progress, sound and haptics switches and the equipped board and stones in app storage. The app sets no cookies of its own: the Turnstile view runs incognito, and a short re-authentication cookie is used only for account deletion.
3. **The daily activity signal and local-game counters are web-only.** The app sends neither. The text should say so, or say "the website".
4. **Not described:** quick match (rating and rating deviation go into a 90-second ticket and a queue entry); the boards-and-stones collection (`player_cosmetic`, deleted with the account); public statistics, head-to-head and rating history on profiles; the public leaderboards.
5. **Former usernames are kept for as long as the account exists.** They redirect publicly to the current name and are released 30 days after deletion. The copy says former names are "reserved", but gives no retention period.
6. **Rating-integrity audit rows are kept after account deletion and cannot be edited.** These are the admin notes with a free-text reason, keyed by the internal user id. The copy mentions internal notes but not that they outlive deletion.
7. **Restore points:** D1 and SQLite-backed Durable Objects keep point-in-time restore data for 30 days on the Workers Paid plan. The current wording ("restoring a backup does not bring back a deleted account") is an operating promise. It should be paired with the 30-day fact (see `cloudflare-checks.md`).
8. **The age position needs a decision** that matches the store answers (13+ is proposed in `../store-forms/play-declarations.md`). The copy says only that the service is not designed for collecting children's data. It sets no minimum age and mentions no parental consent.
9. **If ads ship, the policy needs an advertising section.** The founder decided on 2026-12-08 to add ad slots. The network is not chosen; the store forms assume Google AdMob. The policy currently says there are no ads and names no ad partner. With AdMob it must name Google as an ad partner, and list the data the ads SDK collects (advertising ID, IP-derived approximate location, ad interactions, diagnostics). It must explain personalised versus non-personalised ads and the consent message shown in the EEA, UK and Switzerland, and on iOS the App Tracking Transparency choice. It must say how to opt out (device ad settings) and link Google's partner-sites policy. An outline is in `data-collection-summary.md` §11. Section 1 (`guudmar`), the services section (`adeegyada`), the children section (`carruurta`) and the rights section (`xuquuqda`) all change.

## Page header

**title**

> Sharciga iyo asturnaanta

Legal and privacy

**description**

> Akhri sida Shaxda u kaydiso una isticmaasho xogta, iyo shuruudaha lagu isticmaalo bogga, akoonka, iyo ciyaarta.

Read how Shaxda stores and uses data, and the terms for using the site, the account and the game.

**hero.eyebrow**

> Asturnaanta iyo shuruudaha isticmaalka

Privacy and terms of use

**hero.heading**

> Sharciga iyo asturnaanta

Legal and privacy

**hero.intro**

> Boggan wuxuu hal meel ku sharxayaa xogta Shaxda qabato, sababta loo qabto, muddada la hayo, iyo shuruudaha isticmaalka adeegga.

This page explains in one place the data Shaxda holds, why it is held, how long it is kept, and the terms of use of the service.

**Cusboonaysiin ugu dambeeyay:** 8 Diseembar 2026 — _Last updated: 8 December 2026_

## 1. What this page covers (`#guudmar`)

Somali heading: _Waxa boggani daboolayo_

**Paragraph 1** (`guudmar.paragraphs[0]`)

> Shaxda waa adeeg bilaash ah oo lagu barto laguna ciyaaro ciyaarta dhaqameed ee shaxda. Shaxda Game PLC ayaa maamula bogga, akoonka Shaxda, iyo adeegga ciyaarta khadka.

Shaxda is a free service for learning and playing the traditional game of shax. Shaxda Game PLC operates the site, Shaxda accounts and the online game service.

**Paragraph 2** (`guudmar.paragraphs[1]`)

> Qaybaha asturnaantu waxay sharxayaan xogta ku jirta qalabkaaga, xogta akoonka haddii aad Google ku gasho, xogta loo diro adeegga marka aad khadka ku ciyaarto, iyo adeeg bixiyeyaasha boggu adeegsado. Qaybaha shuruuduhu waxay qeexayaan sida adeegga loo isticmaali karo.

The privacy sections explain the data on your device, account data if you sign in with Google, data sent to the service when you play online, and the service providers the site uses. The terms sections set out how the service may be used.

**Note 1** (`guudmar.notes[0]`)

> Ha u qaadan qoraalkan talo sharci. Xuquuqda aad sharciga ku leedahay waxay ku xirnaan kartaa meesha aad joogto.

Do not treat this text as legal advice. Your legal rights may depend on where you are.

**Reviewer notes**

- "Sign in with Google" should become provider-neutral (Google or Apple).
- The copy speaks of "the site" (bogga) throughout. It needs a sentence saying it covers the Shaxda apps for iOS and Android too.

## 2. Data Shaxda uses (`#xogta`)

Somali heading: _Xogta Shaxda isticmaasho_

**Paragraph 1** (`xogta.paragraphs[0]`)

> Akoonku waa ikhtiyaari. Waxaad ku ciyaari kartaa marti ahaan adigoon akoon samaysan: martidu waxay doorataa magac bandhig, qalabkuna wuxuu samaystaa aqoonsi marti oo aan kala sooc lahayn. Haddii aad Google ku gasho, waxaad yeelanaysaa akoon leh magac dadweyne oo joogto ah iyo bog dadweyne.

An account is optional. You can play as a guest without creating an account: a guest chooses a display name, and the device creates a random guest identifier. If you sign in with Google, you get an account with a permanent public name and a public page.

**Paragraph 2** (`xogta.paragraphs[1]`)

> Xogta akoonka waxaa lagu kaydiyaa kaydka xogta Shaxda. Marka ciyaar khadka ahi bilaabato oo dhammaato iyadoo labada ciyaaryahanba akoon ku galeen, Shaxda waxay kaydisaa natiijada, sababta ay ku dhammaatay, tirada dhagaxa iyo qabashooyinka, waqtiyada, tallaabooyinka ciyaarta, koodhka qolka, iyo aqoonsiga gudaha ee labada akoon. Magacyo laguma kaydiyo ciyaarta. Magaca dadweynaha iyo sawirka akoonka ee hadda ayaa la muujiyaa. Ciyaaraha uu marti ka qayb qaatay lama kaydiyo.

Account data is stored in Shaxda's database. When an online game starts and ends with both players signed in to accounts, Shaxda stores the result, the reason it ended, the counts of stones and captures, the times, the moves of the game, the room code and the internal identifiers of both accounts. Names are not stored with the game; the account's current public name and picture are shown. Games in which a guest took part are not stored.

**Paragraph 3** (`xogta.paragraphs[2]`)

> Ciyaarta Saaxiibtinimada waxaa bogga ku arki kara labada ciyaaryahan oo keliya. Haddii labada ciyaaryahan oggolaadaan Tartan kahor bilowga, qof walba wuu arki karaa natiijada iyo magacyada dadweynaha ee ciyaarta. Ciyaaraha la kaydiyay way sii jiraan haddii akoon la tirtiro. Magaca akoonkaas waxaa lagu beddelaa "Xubin la tirtiray".

A Friendly (Saaxiibtinimo) game can be seen on the site only by its two players. If both players agree to Tartan (rated play) before the start, anyone can see the result and the players' public names. Saved games remain if an account is deleted; that account's name is replaced with "Deleted member".

**Paragraph 4** (`xogta.paragraphs[3]`)

> Maamulka Shaxda wuxuu kaydin karaa qoraallo gudaha ah oo ku saabsan dib-u-eegista ciyaaraha Tartanka iyo akoonnada; qoraalladaas lama soo bandhigo.

Shaxda administrators may keep internal notes about reviews of rated games and accounts; those notes are not displayed.

**Paragraph 5** (`xogta.paragraphs[4]`)

> Marka aad ka warbixiso ama xannibto ciyaaryahan, Shaxda waxay kaydisaa aqoonsiga gudaha ee labada akoon, magaca aad aragtay, sababta aad dooratay, koodhka qolka haddii ay ahayd qol, iyo waqtiga. Ciyaaryahanka lagama sheego cidda ka warbixisay ama xannibtay. Warbixin la xalliyey waxaa la tirtiraa 180 maalmood kadib, tirtiridda akoonkuna waxay tirtirtaa warbixinnadiisa iyo xannibaadyadiisa.

When you report or block a player, Shaxda stores the internal identifiers of both accounts, the name you saw, the reason you chose, the room code if it was in a room, and the time. The player is not told who reported or blocked them. A resolved report is deleted after 180 days, and deleting an account deletes its reports and blocks.

**Bullet 1** (`xogta.bullets[0]`)

> Xogta qalabka: ciyaarta maxalliga ah, aqoonsiga martida, magaca bandhigga, dookha codka, iyo xusuusta diidmada rakibidda.

Device data: the local game, the guest identifier, the display name, the sound preference, and the record that you dismissed the install prompt.

**Bullet 2** (`xogta.bullets[1]`)

> Xogta akoonka: iimaylka Google ee la xaqiijiyay, aqoonsiga Google iyo xogta gelitaanka ee Google soo diro, magaca dadweynaha iyo magacyadii hore, dookha sawirka, iyo diiwaanka fadhiyada gelitaanka.

Account data: the verified Google email, the Google identifier and the sign-in data Google sends, the public name and former names, the picture preference, and the record of sign-in sessions.

**Bullet 3** (`xogta.bullets[2]`)

> Xogta qolka: aqoonsiyada martida ama akoonka, magacyada bandhigga ama magacyada dadweynaha, koodhka qolka, xaaladda ciyaarta, iyo waqtiyada hawsha.

Room data: guest or account identifiers, display names or public names, the room code, the game state and activity times.

**Bullet 4** (`xogta.bullets[3]`)

> Xogta ilaalinta: cinwaanka IP-ga, waqtiyada isku dayga qol-samaynta, iyo calaamadaha biraawsarka ama qalabka ee hubinta amniga.

Protection data: the IP address, the times of room-creation attempts, and browser or device signals for the security check.

**Bullet 5** (`xogta.bullets[4]`)

> Xogta tirakoobka: summad magac-beddel ah oo maalinle ah (90 maalmood) iyo tirooyin maalinle ah oo la isku geeyey.

Statistics data: a daily pseudonymous token (90 days) and aggregated daily counts.

**Bullet 6** (`xogta.bullets[5]`)

> Xogta cabbirka: jidka bogga, halka booqashadu ka timid, waddanka, biraawsarka, nidaamka qalabka, iyo nooca qalabka.

Measurement data: page path, where the visit came from, country, browser, device operating system and device type.

**Reviewer notes**

- Device data (bullet 1) lists browser items. For the app it is: local game, lesson progress, sound and haptics preferences, equipped board and stones, the guest id, and the session token in Secure Store. The app has no install prompt.
- Account data (bullet 2) should name Apple as well as Google. The Google profile-photo URL is stored at sign-up and never refreshed.
- Rated (Tartan) games are public with their replays (the full move list), not only "the result and the public names". Profiles also show statistics, head-to-head and rating history.
- Statistics data (bullet 5): the 90-day pseudonymous token comes only from the website's heartbeat. The app never sends it.
- Measurement data (bullet 6) is Cloudflare Web Analytics on the website only. The app has no measurement SDK.

## 3. What is stored on your device (`#kaydka-qalabka`)

Somali heading: _Waxa ku kaydsan qalabkaaga_

**Paragraph 1** (`kaydka-qalabka.paragraphs[0]`)

> Shaxda waxay biraawsarkaaga ku kaydisaa ciyaarta maxalliga ah iyo dookhyo kooban. Nuqulladan qalabka ku jira si toos ah looguma raro kayd xogeed dhexe. Haddii aad Google ku gasho, biraawsarku wuxuu sidoo kale kaydiyaa cookie fadhi oo lagama maarmaan ah; qaybta akoonka ayaa sharxaysa.

Shaxda stores the local game and a few preferences in your browser. These copies on the device are not automatically sent to a central database. If you sign in with Google, the browser also stores a strictly necessary session cookie; the account section explains it.

**Paragraph 2** (`kaydka-qalabka.paragraphs[1]`)

> Si ciyaarta maxalliga ahi u shaqayn karto marka khadku maqan yahay, biraawsarku wuxuu qalabka ku kaydiyaa faylasha bogga, sawirrada, iyo codadka. Kaydkan waxaa laga saari karaa dejimaha biraawsarka ama marka barnaamijka laga tirtiro qalabka.

So that the local game works offline, the browser stores the site's files, images and sounds on the device. This storage can be removed in the browser settings or by deleting the app from the device.

**Detail 1: Local game** (`kaydka-qalabka.details[0]`, _Ciyaarta maxalliga ah_)

> Xaaladda ciyaarta maxalliga ah; waxay ku jirtaa qalabkaaga oo keliya.

The state of the local game; it stays on your device only.

**Detail 2: Guest identifier** (`kaydka-qalabka.details[1]`, _Aqoonsiga martida_)

> Aqoonsi aan kala sooc lahayn oo qalabku sameeyo; waxaa loo diraa server-ka marka aad qol marti ah gasho ama biraawsarku diro calaamadda firfircoonida.

A random identifier the device creates; it is sent to the server when you enter a guest room or the browser sends the activity signal.

**Detail 3: Activity signal** (`kaydka-qalabka.details[2]`, _Calaamadda firfircoonida_)

> Taariikhda (UTC) ee biraawsarku ugu dambeysay u sheegay server-ka inuu firfircoon yahay, loo kala saaray marti iyo magaca dadweynaha akoon kasta. Waxaa la hayaa taariikhihii ugu dambeeyey ee maalinta la diiwaangeliyey.

The date (UTC) on which the browser last told the server it was active, kept separately for the guest and for each account's public name. The latest recorded dates are kept.

**Detail 4: Display name** (`kaydka-qalabka.details[3]`, _Magaca bandhigga_)

> Magaca bandhigga; wuxuu ku sii jiraa qalabkaaga, waxaana loo diraa server-ka marka aad qol marti ah gasho.

The display name; it stays on your device and is sent to the server when you enter a guest room.

**Detail 5: Sound preference** (`kaydka-qalabka.details[4]`, _Dookha codka_)

> Dookha ah in codadka ciyaartu shidan yihiin ama dansan yihiin.

Whether game sounds are on or off.

**Detail 6: Install prompt** (`kaydka-qalabka.details[5]`, _Soo-jeedinta rakibidda_)

> Xusuusta ah inaad hadda diidday soo-jeedinta rakibidda.

The record that you dismissed the install prompt.

**Reviewer notes**

- This section is browser-only. Add an app paragraph covering Secure Store (session token, guest id) and app storage (local game, lessons, preferences, equipped cosmetics). All of it is removed by uninstalling the app. Signing out deletes the session token. The guest id stays until the app is uninstalled.
- The activity-signal row does not apply to the app.

## 4. Google account and public profile (`#akoonka`)

Somali heading: _Akoonka Google iyo bogga dadweynaha_

**Paragraph 1** (`akoonka.paragraphs[0]`)

> Marka aad Google ku gasho, Google wuxuu Shaxda u soo diraa aqoonsigaaga Google, iimaylkaaga la xaqiijiyay, magacaaga, xiriiriyaha sawirkaaga, iyo calaamadaha gelitaanka. Magacaaga Google looma isticmaalo magac ahaan, meelna lagama muujiyo Shaxda. Shaxda uma adeegsato gelitaanka Google inay adeegyada kale ee Google wax ka akhrido.

When you sign in with Google, Google sends Shaxda your Google identifier, your verified email, your name, your picture link and sign-in tokens. Your Google name is not used as your name and is not shown anywhere in Shaxda. Shaxda does not use Google sign-in to read anything from other Google services.

**Paragraph 2** (`akoonka.paragraphs[1]`)

> Kadib waxaad doorataa magac dadweyne iyo sawirka bogga. Magaca dadweynaha iyo sawirka aad doorato ayaa ka muuqda bogga dadweynaha ee akoonkaaga iyo qolalka ciyaarta khadka. Iimaylka, aqoonsiga Google, iyo aqoonsiga gudaha ee akoonku waa gaar; lama tuso ciyaartoyda kale ama booqdayaasha.

Next you choose a public name and a profile picture. The public name and picture you choose appear on your account's public page and in online game rooms. The email, the Google identifier and the account's internal identifier are private; they are not shown to other players or visitors.

**Detail 1: Google email** (`akoonka.details[0]`, _Iimaylka Google_)

> Waa gaar. Waxaa loo isticmaalaa in akoonka Google lagu xiro akoonka Shaxda, waxaadna ku aragtaa bogga akoonkaaga oo keliya.

Private. Used to link the Google account to the Shaxda account; you see it only on your account page.

**Detail 2: Public name** (`akoonka.details[1]`, _Magaca dadweynaha_)

> Waa dadweyne. Waxaa la beddeli karaa 30 maalmood kasta. Magacyadii hore way xafidan yihiin oo qof kale ma qaadan karo, xiriiriyaha bogga ee magac hore wuxuu u gudbaa magacaaga hadda.

Public. Can be changed once every 30 days. Former names are reserved and nobody else can take them; the profile link of a former name forwards to your current name.

**Detail 3: Profile picture** (`akoonka.details[2]`, _Sawirka bogga_)

> Caadi ahaan waa xarafka magacaaga. Xiriiriyaha sawirka Google waa la kaydiyaa, laakiin ma muuqdo ilaa aad doorato. Haddii aad doorato sawirka Google, biraawsarka booqdaha wuxuu sawirka ka codsanayaa Google.

By default it is the initial of your name. The Google picture link is stored but not shown until you choose it. If you choose the Google picture, a visitor's browser requests the picture from Google.

**Detail 4: Sign-in session** (`akoonka.details[3]`, _Fadhiga gelitaanka_)

> Cookie lagama maarmaan ah ayaa biraawsarkaaga kugu haya adigoo galsan. Shaxda waxay kaydisaa fadhiga, waqtiyadiisa, cinwaanka IP-ga, iyo macluumaadka biraawsarka si akoonka loo ilaaliyo. Fadhigu wuxuu dhacaa 7 maalmood oo aan la isticmaalin kadib, ama marka aad akoonka ka baxdo.

A strictly necessary cookie keeps you signed in in your browser. Shaxda stores the session, its times, the IP address and browser information to protect the account. The session expires after 7 days without use, or when you sign out.

**Detail 5: Google sign-in flow** (`akoonka.details[4]`, _Habka gelitaanka Google_)

> Inta gelitaanku socdo, cookie gaaban oo ugu badnaan 5 daqiiqo ah iyo diiwaan ku-meel-gaar ah oo ugu badnaan 10 daqiiqo ah ayaa hubiya in jawaabta Google ay adiga kuu socoto.

While sign-in is in progress, a short-lived cookie of at most 5 minutes and a temporary record of at most 10 minutes check that Google's response is meant for you.

**Note 1** (`akoonka.notes[0]`)

> Waxaad tirtiridda ka codsan kartaa bogga akoonkaaga. Isla markiiba boggaaga dadweynaha waa la qariyaa, gelitaannada waa la xiraa, ciyaar akoon oo cusubna ma bilaabi kartid. Toddoba maalmood gudahood Google ku gal si aad uga noqoto codsiga. Markay muddadu dhammaato, xogta aqoonsiga waa la tirtiraa. Ciyaaraha la kaydiyay iyo darajooyinkooda way sii jiraan iyagoo ku tusaya "Xubin la tirtiray".

You can request deletion from your account page. Straight away your public page is hidden, sign-ins are closed, and you cannot start a new account game. Sign in with Google within seven days to withdraw the request. When the period ends, identity data is deleted. Saved games and their ratings remain, shown as "Deleted member".

**Note 2** (`akoonka.notes[1]`)

> Magacyada dadweynaha waxaa la hayaa 30 maalmood tirtiridda ka dib. Summadaha tirakoobka si caadi ah ayay u dhacaan 90 maalmood gudahood. Soo celinta kaydka xogtu dib uma soo celiso akoon la tirtiray.

Public names are held for 30 days after deletion. Statistics tokens normally expire within 90 days. Restoring a database backup does not bring back a deleted account.

**Reviewer notes**

- Make this section provider-neutral. With Apple: Shaxda receives Apple's user id and an email, which may be a private relay address. The iOS app does not request the name. On Android, Apple may send the name, but it is not stored.
- "Shaxda does not use Google sign-in to read anything from other Google services" is accurate. The server also nulls the provider access, refresh and ID tokens instead of storing them.
- The 7-day session matches Better Auth's default: 7 days, renewed after 1 day of use. Expired session and verification rows are deleted by the nightly auth.purge job (migration 0014 indexes `expires_at` on both tables). Until then the session row keeps the IP address and user agent.
- The 5-minute cookie and 10-minute state record apply to web sign-in. The app's native sign-in uses ID tokens. Android Apple sign-in uses a PKCE exchange.
- Deletion note: on the app the user requests deletion from the Adiga tab, and cancels by signing in again with the same provider within 7 days. Apple-account users cannot sign in on the website, which is Google-only. For them the web deletion path in `#tirtirid` does not work.
- "Restoring a database backup does not bring back a deleted account": see main gap 7.

## 5. Online game room data (`#ciyaarta-martida`)

Somali heading: _Xogta qolalka ciyaarta khadka_

**Paragraph 1** (`ciyaarta-martida.paragraphs[0]`)

> Marka aad samayso ama gasho qol marti ah, aqoonsiga martida iyo magaca bandhigga waxaa loo diraa server-ka ciyaarta ee Shaxda. Waxaa lagu hayaa qolka si labada ciyaaryahan loo kala garto, xaaladda ciyaartana loo waafajiyo.

When you create or join a guest room, the guest identifier and display name are sent to Shaxda's game server. They are kept in the room so the two players can be told apart and the game state kept in step.

**Paragraph 2** (`ciyaarta-martida.paragraphs[1]`)

> Haddii aad akoonkaaga ku ciyaarto, boggu wuxuu server-ka ciyaarta u diraa xaqiijin saxiixan oo muddo gaaban shaqaysa. Xaqiijintu waxay sidaa aqoonsiga gudaha ee akoonka, magaca dadweynaha, iyo sawirka la doortay. Qolku wuxuu aqoonsiga gudaha u hayaa si gaar ah si kursigu akoonkaaga ugu xirnaado; ciyaaryahanka kale wuxuu arkaa magaca dadweynaha iyo sawirka oo keliya. Iimaylka iyo cookie-ga gelitaanka looma diro server-ka ciyaarta.

If you play with your account, the site sends the game server a signed confirmation that is valid for a short time. It carries the account's internal identifier, the public name and the chosen picture. The room keeps the internal identifier privately so that the seat is tied to your account; the other player sees only the public name and picture. The email and the sign-in cookie are not sent to the game server.

**Paragraph 3** (`ciyaarta-martida.paragraphs[2]`)

> Xaaladda qolka waxaa ka mid ah boosaska ciyaartoyda, magacyada bandhigga, looxa, wareegga, iyo waqtiyada xiriirka. Server-ku wuxuu hubiyaa tallaabo kasta oo ciyaarta khadka ah. Qof haysta koodhka ama xiriiriyaha qolka ayaa isku dayi kara inuu qolka galo.

Room state includes the players' seats, display names, the board, the turn and connection times. The server checks every online move. Anyone who has the room code or link can try to join the room.

**Detail 1: Guest identifier** (`ciyaarta-martida.details[0]`, _Aqoonsiga martida_)

> Waxaa lagu sameeyaa qalabkaaga, laakiin waxaa loo diraa server-ka oo qolka lagu hayaa inta fadhigu socdo.

Created on your device, but sent to the server and kept in the room while the session lasts.

**Detail 2: Game state** (`ciyaarta-martida.details[1]`, _Xaaladda ciyaarta_)

> Xaaladda qolka waa la tirtiraa 60 daqiiqo oo firfircoonaan la'aan ah kadib. Haddii natiijo akoon weli sugayso in la kaydiyo, qolka waa la hayaa ilaa kaydintu guulaysato ama hawlwadeenku xalliyo.

Room state is deleted after 60 minutes of inactivity. If an account result is still waiting to be saved, the room is kept until saving succeeds or an operator resolves it.

**Note 1** (`ciyaarta-martida.notes[0]`)

> La wadaag xiriiriyaha qolka qofka aad rabto inaad la ciyaarto oo keliya, hana u adeegsan magaca bandhigga xog gaar ah oo xasaasi ah.

Share the room link only with the person you want to play with, and do not use private or sensitive information as a display name.

**Reviewer notes**

- Accurate for the app. The guest display name (1–40 characters) and the random guest id go to the room Durable Object, and the account seat uses a 90-second signed ticket.
- Room storage is deleted 60 minutes after the last activity. A room whose account match has not yet saved keeps its data while the save is retried: up to 72 hours or 77 attempts, then until an operator retries or discards it. "Until an operator resolves it" covers this.

## 6. Usage statistics (`#cabbiraadda`)

Somali heading: _Tirakoobka isticmaalka_

**Paragraph 1** (`cabbiraadda.paragraphs[0]`)

> Shaxda waxay maalin kasta tirisaa inta biraawsar iyo akoon ee adeegga isticmaala. Maalintii hal mar, biraawsarkaagu wuxuu server-ka u diraa calaamad muujinaysa inuu firfircoon yahay.

Every day Shaxda counts how many browsers and accounts use the service. Once a day your browser sends the server a signal showing that it is active.

**Paragraph 2** (`cabbiraadda.paragraphs[1]`)

> Server-ku wuxuu isticmaalaa aqoonsiga martida ee biraawsarka; haddii aad gashay akoonkaaga, wuxuu sidoo kale isticmaalaa aqoonsiga gudaha ee akoonka. Aqoon kasta wuxuu u beddelaa summad lagu sameeyey fure sir ah, kadibna wuxuu kaydiyaa summadda, taariikhda (UTC), iyo in ay tahay biraawsar ama akoon; labada summadood lama isku xiro. Aqoonsiga ceeriin, cinwaanka IP-ga, iyo magaca dadweynaha laguma kaydiyo tirakoobkan.

The server uses the browser's guest identifier and, if you are signed in, the account's internal identifier. It turns each identifier into a token made with a secret key, then stores the token, the date (UTC) and whether it is a browser or an account; the two tokens are not linked to each other. The raw identifier, the IP address and the public name are not stored in these statistics.

**Paragraph 3** (`cabbiraadda.paragraphs[2]`)

> Summaddu waa magac-beddel: ma muujiso magacaaga, laakiin maalin kasta way isku mid tahay, sidaas darteed maalmaha isticmaalka waa la isku xiri karaa. Safafka summadaha waxaa la tirtiraa 90 maalmood kadib; tirooyinka maalinlaha ah ee la isku geeyey waa la sii hayaa.

The token is pseudonymous: it does not reveal your name, but it is the same every day, so days of use can be linked. Token rows are deleted after 90 days; the aggregated daily counts are kept.

**Paragraph 4** (`cabbiraadda.paragraphs[3]`)

> Waxaa kale oo la tiriyaa ciyaaraha maxalliga ah ee la bilaabay iyo kuwa la dhammeeyey. Tirooyinkan maalinlaha ah aqoonsi ma xambaaraan, lamana diro marka qalabku khadka ka maqan yahay.

Local games started and finished are also counted. These daily counts carry no identifier and are not sent while the device is offline.

**Paragraph 5** (`cabbiraadda.paragraphs[4]`)

> Server-ka ciyaarta khadka wuxuu tiriyaa qolalka la sameeyey ama la galay iyo ciyaaraha la bilaabay ama la dhammeeyey. Wuxuu kaydiyaa tirooyin maalinle ah oo keliya, aqoonsi, koodh qol, ama magac la'aan.

The online game server counts rooms created or joined and games started or finished. It stores only daily counts, with no identifier, room code or name.

**Paragraph 6** (`cabbiraadda.paragraphs[5]`)

> Shaxda waxay isticmaali kartaa adeeg cabbir booqasho oo aan isticmaalin cookie ama kayd qalab. Adeeggaasi wuxuu helaa cabbirro la isku geeyey oo ku saabsan booqashada.

Shaxda may use a visit-measurement service that uses no cookies or device storage. That service receives aggregated measurements about visits.

**Paragraph 7** (`cabbiraadda.paragraphs[6]`)

> Cabbirrada waxaa ka mid noqon kara jidka bogga, bogga ama goobta booqashada laga yimid, waddanka, biraawsarka, nidaamka qalabka, iyo haddii qalabku yahay kombiyuutar, moobil, ama tablet. Xogtan waxaa la hayaa ugu badnaan lix bilood.

The measurements may include the page path, the page or site the visit came from, country, browser, device operating system, and whether the device is a computer, phone or tablet. This data is kept for at most six months.

**Reviewer notes**

- Paragraphs 1–4 describe the website heartbeat and local-game counters. The app sends neither, so qualify them as "on the website".
- Paragraph 5 (online server counters) applies to the app too, and is accurate: daily totals only.
- Paragraphs 6–7: see `cloudflare-checks.md` §2. Cloudflare documents six months as the window in which reports can be viewed. Full-detail data is kept 7 days, then sampled. Cloudflare does not publish a deletion period. Keep this only if Web Analytics is on for the zone.

## 7. Request limits and security check (`#ilaalinta`)

Somali heading: _Xaddidaadda codsiyada iyo hubinta amniga_

**Paragraph 1** (`ilaalinta.paragraphs[0]`)

> Si loo yareeyo samaynta qolal badan iyo isticmaalka otomaatiga ah, Shaxda waxay muddo gaaban haysaa cinwaanka IP-ga ee qofka qolka sameeya iyo waqtiyada isku dayga.

To limit mass room creation and automated use, Shaxda keeps the IP address of the person creating a room and the attempt times for a short time.

**Paragraph 2** (`ilaalinta.paragraphs[1]`)

> Marka qol la samaynayo, boggu wuxuu samaynayaa hubin amni oo kala saarta qof iyo aalad otomaatig ah. Hubintani waxay adeeg bixiyaha amniga u dirtaa cinwaanka IP-ga iyo calaamado biraawsar iyo qalab, waxayna biraawsarkaaga ku dhigi kartaa cookie amni.

When a room is created, the page runs a security check that tells a person from an automated tool. The check sends the IP address and browser and device signals to the security provider, and may set a security cookie in your browser.

**Detail 1: IP address and attempt times** (`ilaalinta.details[0]`, _Cinwaanka IP-ga iyo waqtiyada isku dayga_)

> Waxay caadi ahaan ku jiraan diiwaanka qolalka ugu badnaan 70 daqiiqo laga bilaabo samaynta qolka. Haddii natiijo akoon ay sugayso kaydin, diiwaanka waxaa la hayn karaa ilaa kaydintu guulaysato ama hawlwadeenku xalliyo.

Normally held in the room records for at most 70 minutes from room creation. If an account result is waiting to be saved, the record may be kept until saving succeeds or an operator resolves it.

**Detail 2: Game room state** (`ilaalinta.details[1]`, _Xaaladda qolka ciyaarta_)

> Muddada 60 daqiiqo ee xaaladda qolka waxay ka bilaabataa hawshii ugu dambeysay ee qolka. Qol leh natiijo sugaysa kaydin waa la sii hayaa.

The 60-minute room-state period runs from the room's last activity. A room with a result waiting to be saved is kept.

**Reviewer notes**

- Turnstile wording: see `cloudflare-checks.md` §1. In the app, Turnstile runs in an incognito WebView that loads `challenges.cloudflare.com`. Turnstile needs JavaScript and DOM storage there.
- Room-creation IPs are pruned 70 minutes after room creation. Per-IP attempt timestamps older than 60 seconds are pruned only on the coordinator's next write, so a stray IP can stay longer when the service is idle. Engineering could prune on a timer, or the copy could avoid an exact upper bound.
- Not mentioned: session rows store the IP address and user agent for the session's life (see `akoonka` details). Cloudflare Rate Limiting counts requests per IP in memory only.

## 8. Service providers and operational logs (`#adeegyada`)

Somali heading: _Adeeg bixiyeyaasha iyo diiwaannada hawlgalka_

**Paragraph 1** (`adeegyada.paragraphs[0]`)

> Shaxda waxay isticmaashaa adeeg bixiyeyaal martigeliya bogga iyo server-yada, kaydiya xogta, bixiya hubinta amniga, iyo cabbira booqashada. Sidaas darteed xogta codsiyada, qolalka, iyo akoonka waxay dhex martaa nidaamyadooda. Google wuxuu bixiyaa gelitaanka akoonka.

Shaxda uses service providers that host the site and servers, store data, provide the security check and measure visits. Request, room and account data therefore passes through their systems. Google provides account sign-in.

**Paragraph 2** (`adeegyada.paragraphs[1]`)

> Server-yadu waxay qoraan diiwaanno hawlgal oo ka koobnaan kara macluumaad codsi, khaladaad, iyo xog farsamo oo lagu baaro cilladaha. Diiwaannadan waxaa la hayaa ugu badnaan toddobaad.

The servers write operational logs that may contain request information, errors and technical data used to investigate faults. These logs are kept for at most one week.

**Bullet 1** (`adeegyada.bullets[0]`)

> Adeeg bixiyeyaashani waxay xogta uga shaqayn karaan dalal kala duwan iyagoo raacaya heshiisyadooda iyo sharciyada khuseeya.

These providers may process data in different countries under their agreements and the applicable laws.

**Bullet 2** (`adeegyada.bullets[1]`)

> Shaxda ma iibiso xogta martida ama akoonka, mana isticmaasho xayeysiis, lacag bixin, taageero ganacsi, ama xiriir iib.

Shaxda does not sell guest or account data, and has no advertising, payments, commercial sponsorship or affiliate (sales) relationships.

**Bullet 3** (`adeegyada.bullets[2]`)

> Kaydka xogtu wuxuu hayaa xogta akoonka, ciyaaraha la kaydiyay ee u dhexeeya laba akoon, summadaha tirakoobka (90 maalmood), iyo tirooyin maalinle ah. Aqoonsiga martida ee ceeriin laguma hayo.

The database holds account data, saved games between two accounts, statistics tokens (90 days) and daily counts. The raw guest identifier is not kept there.

**Reviewer notes**

- Worth naming the providers: Cloudflare (hosting, database, Turnstile, Web Analytics), Google (sign-in; profile photos load from Google's servers), Apple (sign-in). Also Expo/EAS (build service only, no runtime SDK), Apple App Store and Google Play (distribution).
- The 7-day log retention is confirmed. See `cloudflare-checks.md` §3.
- If ads ship, bullet 2 ("no advertising") becomes false. The ad network must then be named here as a partner that uses data for its own purposes, not only as a service provider. Google AdMob is the working assumption. See main gap 9.
- "Different countries": supported by Cloudflare's DPA. See `cloudflare-checks.md` §5 for a firmer sentence.

## 9. Children and private data (`#carruurta`)

Somali heading: _Carruurta iyo xogta gaarka ah_

**Paragraph 1** (`carruurta.paragraphs[0]`)

> Shaxda waa ciyaar dhaqameed ay qoysasku wada ciyaari karaan, laakiin adeeggu si gaar ah uguma talagelin ururinta xogta carruurta. Ha gelin magaca bandhigga ama magaca dadweynaha magaca buuxa, cinwaan, dugsi, ama xog kale oo lagu garan karo ilmo.

Shaxda is a traditional game that families can play together, but the service is not specifically designed for collecting children's data. Do not put a full name, address, school or other information that could identify a child in a display name or public name.

**Paragraph 2** (`carruurta.paragraphs[1]`)

> Haddii waalid ama masuul u maleeyo in ilmo soo diray xog gaar ah oo aan loo baahnayn, wuxuu kala xiriiri karaa hi@shaxda.app. Haddii xogtu ku jirto akoon, sheeg magaca dadweynaha ee akoonkaas. Ciyaarta martida akoon ma leh, sidaas darteed aqoonsashada codsigu waxay ku xirnaan kartaa xogta la heli karo iyo qolka weli jira.

If a parent or guardian thinks a child has sent unnecessary private data, they can contact hi@shaxda.app. If the data is in an account, give that account's public name. Guest play has no account, so identifying the request may depend on the data available and on whether the room still exists.

**Reviewer notes**

- See main gap 8. The store answers and this section should state the same age position.

## 10. Your choices and data requests (`#xuquuqda`)

Somali heading: _Doorashooyinkaaga iyo codsiyada xogta_

**Paragraph 1** (`xuquuqda.paragraphs[0]`)

> Xogta qalabkaaga ku kaydsan waxaad ka tirtiri kartaa dejimaha biraawsarka, ama waxaad ka saari kartaa barnaamijka la rakibay. Tani waxay tirtiri kartaa ciyaarta maxalliga ah, aqoonsiga martida, magaca bandhigga, iyo dookhyada ku jira qalabkaas.

You can delete the data stored on your device in the browser settings, or remove the installed app. This may delete the local game, the guest identifier, the display name and the preferences on that device.

**Paragraph 2** (`xuquuqda.paragraphs[1]`)

> Xogta qolalka si otomaatig ah ayay u baaba'daa marka muddada firfircoonaan la'aantu dhammaato. Magaca dadweynaha iyo sawirka bogga waxaad ka beddeli kartaa bogga akoonkaaga. Halkaas ayaad sidoo kale ka codsan kartaa tirtiridda akoonka. Si aad u weydiisato helitaan, sixid ama xog dheeraad ah oo sharcigaagu kuu oggol yahay, la xiriir hi@shaxda.app. Ciyaarta martida akoon ma leh, sidaas darteed mararka qaar xog gaar ah laguma nisbayn karo adiga.

Room data is erased automatically when the inactivity period ends. You can change your public name and profile picture on your account page, and you can also request account deletion there. To ask for access, correction or further information that your law allows, contact hi@shaxda.app. Guest play has no account, so private data sometimes cannot be attributed to you.

**Reviewer notes**

- Add the app: uninstalling removes app storage. Account deletion is under Adiga → delete account.
- No GDPR/UK GDPR lawful bases, controller identity details, supervisory-authority complaint right or international-transfer statement appear anywhere. Whether they are needed depends on where the founder and users are. That is the legal reviewer's call.

## 11. The service you are using (`#shuruudaha`)

Somali heading: _Adeegga aad isticmaalayso_

**Paragraph 1** (`shuruudaha.paragraphs[0]`)

> Markaad isticmaasho Shaxda, waxaad oggolaanaysaa shuruudahan inta sharcigu oggol yahay. Haddii aadan oggolayn, ha isticmaalin ciyaarta, akoonka, ama qaybaha kale ee adeegga.

By using Shaxda you accept these terms to the extent the law allows. If you do not accept them, do not use the game, the account or other parts of the service.

**Paragraph 2** (`shuruudaha.paragraphs[1]`)

> Adeeggu wuxuu bixiyaa bog waxbarasho, ciyaar laba qof oo hal qalab ah, qolal khadka ah oo laba qof ku ciyaaraan, iyo akoon ikhtiyaari ah oo Google lagu galo oo leh magac dadweyne iyo bog dadweyne. Ciyaaraha martida ma kaydiyo, mana bixiyo ballanqaad ah in qol ama ciyaar aan dhammaan dib loo soo celin karo.

The service provides a learning page, a two-player game on one device, online rooms where two people play, and an optional account signed in with Google that has a public name and a public page. It does not store guest games, and makes no promise that an unfinished room or game can be restored.

**Reviewer notes**

- The service description omits the AI opponent, lessons, quick match, ratings, leaderboards, replays and the collection. Apple sign-in is also missing.

## 12. Fair play and protecting the service (`#isticmaal-fiican`)

Somali heading: _Ciyaar caddaalad ah iyo ilaalinta adeegga_

**Paragraph 1** (`isticmaal-fiican.paragraphs[0]`)

> Isticmaal Shaxda si sharci ah, si caddaalad ah, oo ixtiraam leh. Adiga ayaa masuul ka ah magaca bandhigga ama magaca dadweynaha aad doorato, sawirka bogga aad doorato, iyo cidda aad la wadaagto xiriiriyaha qolka.

Use Shaxda lawfully, fairly and respectfully. You are responsible for the display name or public name you choose, the profile picture you choose, and the people you share a room link with.

**Paragraph 2** (`isticmaal-fiican.paragraphs[1]`)

> Waxaad ka warbixin kartaa ama xannibi kartaa ciyaaryahan magaciisu ama dhaqankiisu aanu habboonayn, adigoo isticmaalaya bogga ciyaaryahanka ama qolka ciyaarta. Martida iyo kuwa aan akoon ku jirin waxay warbixinta u diri karaan hi@shaxda.app. Warbixinnada waxaan dib u eegnaa 48 saac gudahood, magac jebiya shuruudahanna waan beddeli karnaa.

You can report or block a player whose name or behaviour is inappropriate, from the player's profile or the game room. Guests and people without an account can send a report to hi@shaxda.app. We review reports within 48 hours, and we may change a name that breaks these terms.

**Bullet 1** (`isticmaal-fiican.bullets[0]`)

> Ha dooran magac bandhig ama magac dadweyne oo aflagaado, handadaad, nacayb, ama qof kale iska dhigaya.

Do not choose a display name or public name that is abusive, threatening or hateful, or that impersonates someone else.

**Bullet 2** (`isticmaal-fiican.bullets[1]`)

> Ha isku dayin inaad hareer marto hubinta amniga, xaddidaadaha codsiga, ama hubinta tallaabooyinka ciyaarta.

Do not try to get around the security check, the request limits or the checking of game moves.

**Bullet 3** (`isticmaal-fiican.bullets[2]`)

> Ha carqaladayn adeegga, ha gelin koodh waxyeello leh, hana isku dayin inaad gasho qol ama nidaam aadan fasax u haysan.

Do not disrupt the service, introduce harmful code, or try to enter a room or system you are not permitted to use.

**Bullet 4** (`isticmaal-fiican.bullets[3]`)

> Ha u isticmaalin adeegga fal sharci-darro ah ama waxyeello u geysanaya qof kale.

Do not use the service for unlawful acts or to harm another person.

**Note 1** (`isticmaal-fiican.notes[0]`)

> Helitaanka adeegga waa la xaddidi karaa ama waa laga joojin karaa codsi, qalab, ama akoon si xun u isticmaala ama khatar geliya adeegga.

Access to the service may be limited or withdrawn for a request, device or account that misuses the service or puts it at risk.

**Reviewer notes**

- New (UGC safety): paragraph 1 describes reporting, blocking, the 48-hour review and forced renames. The 48 hours is provisional until the founder confirms it. See `release/ugc-safety.md`.

## 13. Culture, code and brand (`#milkiyadda`)

Somali heading: _Dhaqanka, koodhka, iyo astaamaha_

**Paragraph 1** (`milkiyadda.paragraphs[0]`)

> Shaxda iyo xeerarkeeda dhaqameed waa dhaxal dhaqameed Soomaaliyeed; boggani ma sheeganayo inuu leeyahay ciyaarta dhaqanka lafteeda. Sharaxaadda, koodhka, naqshadda, sawirrada, codadka, iyo astaamaha mashruuca waxaa laga yaabaa inay leeyihiin xuquuq gaar ah.

Shax and its traditional rules are Somali cultural heritage; this site does not claim to own the traditional game itself. The project's descriptions, code, design, images, sounds and brand may carry their own rights.

**Paragraph 2** (`milkiyadda.paragraphs[1]`)

> Dhammaan xuquuqda astaamaha iyo hantida mashruuca way dhowran yihiin. Ha nuqulan hana qaybin hantida mashruuca adigoon fasax helin, marka laga reebo waxa sharcigu si cad kuu oggol yahay.

All rights in the project's brand and assets are reserved. Do not copy or distribute project assets without permission, except where the law clearly allows it.

**Reviewer notes**

- The `[RUQSADDA ASTAAMAHA]` (brand licence) placeholder was removed. Confirm all-rights-reserved is the intended position, including for the open-source code if the repository is public.

## 14. Availability and limitation of liability (`#dammaanad`)

Somali heading: _Helitaanka iyo xaddidaadda masuuliyadda_

**Paragraph 1** (`dammaanad.paragraphs[0]`)

> Shaxda waxaa lagu bixiyaa sida ay hadda tahay iyo inta la heli karo. Lama ballanqaadayo in adeeggu mar walba shaqaynayo, khalad la'aan yahay, amnigiisu dhammaystiran yahay, ama xogta qolka dib loo soo celin karo.

Shaxda is provided as it is and as available. There is no promise that the service will always work, be free of errors, be fully secure, or that room data can be restored.

**Paragraph 2** (`dammaanad.paragraphs[1]`)

> Inta sharcigu oggol yahay, Shaxda Game PLC masuul kama aha khasaaro dadban, xog lunta, ciyaar go'da, ama waxyeello ka dhalata isticmaalka ama awood la'aanta isticmaalka adeegga. Qodobkani ma xaddidayo masuuliyad aanu sharcigu oggolayn in la xaddido.

To the extent the law allows, Shaxda Game PLC is not liable for indirect loss, lost data, interrupted games, or harm arising from using or being unable to use the service. This clause does not limit any liability that the law does not allow to be limited.

**Reviewer notes**

- Liability wording is generic. Consumer-law limits depend on the jurisdiction chosen in section 16.

## 15. Changes to this page and the service (`#isbeddel`)

Somali heading: _Isbeddellada boggan iyo adeegga_

**Paragraph 1** (`isbeddel.paragraphs[0]`)

> Boggan waa la cusboonaysiin karaa marka adeeggu is beddelo, adeeg bixiye cusub la isticmaalo, ama sharci khuseeya is beddelo. Taariikhda kore ayaa la beddeli doonaa marka nuqul cusub la daabaco.

This page may be updated when the service changes, a new service provider is used, or a relevant law changes. The date at the top will be changed when a new version is published.

**Paragraph 2** (`isbeddel.paragraphs[1]`)

> Haddii isbeddelku muhiim yahay, ogeysiis muuqda ayaa lagu dari karaa bogga. Sii wadidda isticmaalka kadib isbeddelku waxay ku xirnaan doontaa waxa sharciga khuseeya oggol yahay.

If a change is significant, a visible notice may be added to the site. Whether continued use after a change counts as acceptance will depend on what the applicable law allows.

## 16. Contact and governing law (`#xiriirka`)

Somali heading: _Cidda lala xiriirayo iyo sharciga khuseeya_

**Paragraph 1** (`xiriirka.paragraphs[0]`)

> Mulkiilaha ama maamulaha adeegga: Shaxda Game PLC. Su'aalaha asturnaanta, codsiyada xogta, ama arrimaha shuruudahan u dir hi@shaxda.app.

Owner or operator of the service: Shaxda Game PLC. Send privacy questions, data requests or questions about these terms to hi@shaxda.app.

**Paragraph 2** (`xiriirka.paragraphs[1]`)

> Shuruudahani meesha kama saarayaan xuquuq kasta oo khasab ah oo sharciga meesha aad joogto ku siinayo.

These terms do not remove any mandatory rights that the law where you are gives you.

**Reviewer notes**

- The heading says "governing law", but no governing law or jurisdiction is named. The `[WADDANKA SHARCIGA]` placeholder was removed. The legal reviewer should choose one or retitle the section.
- Check that "Shaxda Game PLC" is the exact registered legal name, and add a registered address if the chosen law requires it.

## Deletion block at the top of the page (`#tirtirid`)

Written in `web/src/routes/legal/+page.svelte`, not in `legal.so.ts`. The heading and button come from `siteContent.so.accountDelete`.

**Heading** (`accountDelete.title`)

> Tirtir akoonkaaga

Delete your account

**Step 1**

> Fur bogga codsiga ee hoose. Ku gal akoonka Shaxda ee aad rabto inaad tirtirto.

Open the request page below. Sign in to the Shaxda account you want to delete.

**Step 2**

> Haddii lagu weydiiyo, mar kale gal. Geli magacaaga dadweynaha ama iimaylka uu boggu ku weydiiyo, dabadeed calaamadee sanduuqa xaqiijinta oo dir codsiga.

If asked, sign in again. Enter your public name or the email the page asks for, then tick the confirmation box and send the request.

**Step 3**

> Toddoba maalmood gudahood ayaad isla akoonka ku soo geli kartaa oo codsiga uga noqon kartaa. Markay muddadu dhammaato, xogta aqoonsiga waa la tirtiraa.

Within seven days you can sign in to the same account and withdraw the request. When the period ends, the identity data is deleted.

**Paragraph**

> Ciyaarihii la kaydiyay iyo darajooyinkoodu way sii jiraan. Magacaaga waxaa lagu beddelaa “Xubin la tirtiray”. Magacyadaada dadweynaha waxaa la hayaa 30 maalmood oo kale tirtiridda kadib.

Saved games and their ratings remain. Your name is replaced with "Deleted member". Your public names are held for another 30 days after the deletion.

**Button** (`accountDelete.submit`)

> Codso tirtiridda

Request deletion (links to `/account/delete`).

**Reviewer notes**

- Google Play requires this page to name the app or developer, give the steps, and list what is deleted and what is kept, with retention periods. It covers the steps and what is kept. It should also say what is deleted (email, provider link, sessions, avatar, collection) and name the app ("Shaxda").
- `/account/delete` signs in with Google only. A user whose account uses Apple cannot follow these steps on the web. Add Apple sign-in to the web, or give an email route (hi@shaxda.app) for those users.
- Add the in-app path: Adiga tab → delete account.
