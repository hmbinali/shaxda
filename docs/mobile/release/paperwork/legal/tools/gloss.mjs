// English gloss for packages/i18n/src/content/legal.so.ts, keyed by path.
export const gloss = {
  title: "Legal and privacy",
  description:
    "Read how Shaxda stores and uses data, and the terms for using the site, the account and the game.",
  "hero.eyebrow": "Privacy and terms of use",
  "hero.heading": "Legal and privacy",
  "hero.intro":
    "This page explains in one place the data Shaxda holds, why it is held, how long it is kept, and the terms of use of the service.",
  lastUpdatedLabel: "Last updated",
  lastUpdated: "8 December 2026",

  "guudmar.heading": "What this page covers",
  "guudmar.paragraphs.0":
    "Shaxda is a free service for learning and playing the traditional game of shax. Shaxda Game PLC operates the site, Shaxda accounts and the online game service.",
  "guudmar.paragraphs.1":
    "The privacy sections explain the data on your device, account data if you sign in with Google, data sent to the service when you play online, and the service providers the site uses. The terms sections set out how the service may be used.",
  "guudmar.notes.0":
    "Do not treat this text as legal advice. Your legal rights may depend on where you are.",

  "xogta.heading": "Data Shaxda uses",
  "xogta.paragraphs.0":
    "An account is optional. You can play as a guest without creating an account: a guest chooses a display name, and the device creates a random guest identifier. If you sign in with Google, you get an account with a permanent public name and a public page.",
  "xogta.paragraphs.1":
    "Account data is stored in Shaxda's database. When an online game starts and ends with both players signed in to accounts, Shaxda stores the result, the reason it ended, the counts of stones and captures, the times, the moves of the game, the room code and the internal identifiers of both accounts. Names are not stored with the game; the account's current public name and picture are shown. Games in which a guest took part are not stored.",
  "xogta.paragraphs.2":
    "A Friendly (Saaxiibtinimo) game can be seen on the site only by its two players. If both players agree to Tartan (rated play) before the start, anyone can see the result and the players' public names. Saved games remain if an account is deleted; that account's name is replaced with \"Deleted member\".",
  "xogta.paragraphs.3":
    "Shaxda administrators may keep internal notes about reviews of rated games and accounts; those notes are not displayed.",
  "xogta.paragraphs.4":
    "When you report or block a player, Shaxda stores the internal identifiers of both accounts, the name you saw, the reason you chose, the room code if it was in a room, and the time. The player is not told who reported or blocked them. A resolved report is deleted after 180 days, and deleting an account deletes its reports and blocks.",
  "xogta.bullets.0":
    "Device data: the local game, the guest identifier, the display name, the sound preference, and the record that you dismissed the install prompt.",
  "xogta.bullets.1":
    "Account data: the verified Google email, the Google identifier and the sign-in data Google sends, the public name and former names, the picture preference, and the record of sign-in sessions.",
  "xogta.bullets.2":
    "Room data: guest or account identifiers, display names or public names, the room code, the game state and activity times.",
  "xogta.bullets.3":
    "Protection data: the IP address, the times of room-creation attempts, and browser or device signals for the security check.",
  "xogta.bullets.4":
    "Statistics data: a daily pseudonymous token (90 days) and aggregated daily counts.",
  "xogta.bullets.5":
    "Measurement data: page path, where the visit came from, country, browser, device operating system and device type.",

  "kaydka-qalabka.heading": "What is stored on your device",
  "kaydka-qalabka.paragraphs.0":
    "Shaxda stores the local game and a few preferences in your browser. These copies on the device are not automatically sent to a central database. If you sign in with Google, the browser also stores a strictly necessary session cookie; the account section explains it.",
  "kaydka-qalabka.paragraphs.1":
    "So that the local game works offline, the browser stores the site's files, images and sounds on the device. This storage can be removed in the browser settings or by deleting the app from the device.",
  "kaydka-qalabka.details.0.term": "Local game",
  "kaydka-qalabka.details.0.detail":
    "The state of the local game; it stays on your device only.",
  "kaydka-qalabka.details.1.term": "Guest identifier",
  "kaydka-qalabka.details.1.detail":
    "A random identifier the device creates; it is sent to the server when you enter a guest room or the browser sends the activity signal.",
  "kaydka-qalabka.details.2.term": "Activity signal",
  "kaydka-qalabka.details.2.detail":
    "The date (UTC) on which the browser last told the server it was active, kept separately for the guest and for each account's public name. The latest recorded dates are kept.",
  "kaydka-qalabka.details.3.term": "Display name",
  "kaydka-qalabka.details.3.detail":
    "The display name; it stays on your device and is sent to the server when you enter a guest room.",
  "kaydka-qalabka.details.4.term": "Sound preference",
  "kaydka-qalabka.details.4.detail": "Whether game sounds are on or off.",
  "kaydka-qalabka.details.5.term": "Install prompt",
  "kaydka-qalabka.details.5.detail":
    "The record that you dismissed the install prompt.",

  "akoonka.heading": "Google account and public profile",
  "akoonka.paragraphs.0":
    "When you sign in with Google, Google sends Shaxda your Google identifier, your verified email, your name, your picture link and sign-in tokens. Your Google name is not used as your name and is not shown anywhere in Shaxda. Shaxda does not use Google sign-in to read anything from other Google services.",
  "akoonka.paragraphs.1":
    "Next you choose a public name and a profile picture. The public name and picture you choose appear on your account's public page and in online game rooms. The email, the Google identifier and the account's internal identifier are private; they are not shown to other players or visitors.",
  "akoonka.details.0.term": "Google email",
  "akoonka.details.0.detail":
    "Private. Used to link the Google account to the Shaxda account; you see it only on your account page.",
  "akoonka.details.1.term": "Public name",
  "akoonka.details.1.detail":
    "Public. Can be changed once every 30 days. Former names are reserved and nobody else can take them; the profile link of a former name forwards to your current name.",
  "akoonka.details.2.term": "Profile picture",
  "akoonka.details.2.detail":
    "By default it is the initial of your name. The Google picture link is stored but not shown until you choose it. If you choose the Google picture, a visitor's browser requests the picture from Google.",
  "akoonka.details.3.term": "Sign-in session",
  "akoonka.details.3.detail":
    "A strictly necessary cookie keeps you signed in in your browser. Shaxda stores the session, its times, the IP address and browser information to protect the account. The session expires after 7 days without use, or when you sign out.",
  "akoonka.details.4.term": "Google sign-in flow",
  "akoonka.details.4.detail":
    "While sign-in is in progress, a short-lived cookie of at most 5 minutes and a temporary record of at most 10 minutes check that Google's response is meant for you.",
  "akoonka.notes.0":
    'You can request deletion from your account page. Straight away your public page is hidden, sign-ins are closed, and you cannot start a new account game. Sign in with Google within seven days to withdraw the request. When the period ends, identity data is deleted. Saved games and their ratings remain, shown as "Deleted member".',
  "akoonka.notes.1":
    "Public names are held for 30 days after deletion. Statistics tokens normally expire within 90 days. Restoring a database backup does not bring back a deleted account.",

  "ciyaarta-martida.heading": "Online game room data",
  "ciyaarta-martida.paragraphs.0":
    "When you create or join a guest room, the guest identifier and display name are sent to Shaxda's game server. They are kept in the room so the two players can be told apart and the game state kept in step.",
  "ciyaarta-martida.paragraphs.1":
    "If you play with your account, the site sends the game server a signed confirmation that is valid for a short time. It carries the account's internal identifier, the public name and the chosen picture. The room keeps the internal identifier privately so that the seat is tied to your account; the other player sees only the public name and picture. The email and the sign-in cookie are not sent to the game server.",
  "ciyaarta-martida.paragraphs.2":
    "Room state includes the players' seats, display names, the board, the turn and connection times. The server checks every online move. Anyone who has the room code or link can try to join the room.",
  "ciyaarta-martida.details.0.term": "Guest identifier",
  "ciyaarta-martida.details.0.detail":
    "Created on your device, but sent to the server and kept in the room while the session lasts.",
  "ciyaarta-martida.details.1.term": "Game state",
  "ciyaarta-martida.details.1.detail":
    "Room state is deleted after 60 minutes of inactivity. If an account result is still waiting to be saved, the room is kept until saving succeeds or an operator resolves it.",
  "ciyaarta-martida.notes.0":
    "Share the room link only with the person you want to play with, and do not use private or sensitive information as a display name.",

  "cabbiraadda.heading": "Usage statistics",
  "cabbiraadda.paragraphs.0":
    "Every day Shaxda counts how many browsers and accounts use the service. Once a day your browser sends the server a signal showing that it is active.",
  "cabbiraadda.paragraphs.1":
    "The server uses the browser's guest identifier and, if you are signed in, the account's internal identifier. It turns each identifier into a token made with a secret key, then stores the token, the date (UTC) and whether it is a browser or an account; the two tokens are not linked to each other. The raw identifier, the IP address and the public name are not stored in these statistics.",
  "cabbiraadda.paragraphs.2":
    "The token is pseudonymous: it does not reveal your name, but it is the same every day, so days of use can be linked. Token rows are deleted after 90 days; the aggregated daily counts are kept.",
  "cabbiraadda.paragraphs.3":
    "Local games started and finished are also counted. These daily counts carry no identifier and are not sent while the device is offline.",
  "cabbiraadda.paragraphs.4":
    "The online game server counts rooms created or joined and games started or finished. It stores only daily counts, with no identifier, room code or name.",
  "cabbiraadda.paragraphs.5":
    "Shaxda may use a visit-measurement service that uses no cookies or device storage. That service receives aggregated measurements about visits.",
  "cabbiraadda.paragraphs.6":
    "The measurements may include the page path, the page or site the visit came from, country, browser, device operating system, and whether the device is a computer, phone or tablet. This data is kept for at most six months.",

  "ilaalinta.heading": "Request limits and security check",
  "ilaalinta.paragraphs.0":
    "To limit mass room creation and automated use, Shaxda keeps the IP address of the person creating a room and the attempt times for a short time.",
  "ilaalinta.paragraphs.1":
    "When a room is created, the page runs a security check that tells a person from an automated tool. The check sends the IP address and browser and device signals to the security provider, and may set a security cookie in your browser.",
  "ilaalinta.details.0.term": "IP address and attempt times",
  "ilaalinta.details.0.detail":
    "Normally held in the room records for at most 70 minutes from room creation. If an account result is waiting to be saved, the record may be kept until saving succeeds or an operator resolves it.",
  "ilaalinta.details.1.term": "Game room state",
  "ilaalinta.details.1.detail":
    "The 60-minute room-state period runs from the room's last activity. A room with a result waiting to be saved is kept.",

  "adeegyada.heading": "Service providers and operational logs",
  "adeegyada.paragraphs.0":
    "Shaxda uses service providers that host the site and servers, store data, provide the security check and measure visits. Request, room and account data therefore passes through their systems. Google provides account sign-in.",
  "adeegyada.paragraphs.1":
    "The servers write operational logs that may contain request information, errors and technical data used to investigate faults. These logs are kept for at most one week.",
  "adeegyada.bullets.0":
    "These providers may process data in different countries under their agreements and the applicable laws.",
  "adeegyada.bullets.1":
    "Shaxda does not sell guest or account data, and has no advertising, payments, commercial sponsorship or affiliate (sales) relationships.",
  "adeegyada.bullets.2":
    "The database holds account data, saved games between two accounts, statistics tokens (90 days) and daily counts. The raw guest identifier is not kept there.",

  "carruurta.heading": "Children and private data",
  "carruurta.paragraphs.0":
    "Shaxda is a traditional game that families can play together, but the service is not specifically designed for collecting children's data. Do not put a full name, address, school or other information that could identify a child in a display name or public name.",
  "carruurta.paragraphs.1":
    "If a parent or guardian thinks a child has sent unnecessary private data, they can contact hi@shaxda.app. If the data is in an account, give that account's public name. Guest play has no account, so identifying the request may depend on the data available and on whether the room still exists.",

  "xuquuqda.heading": "Your choices and data requests",
  "xuquuqda.paragraphs.0":
    "You can delete the data stored on your device in the browser settings, or remove the installed app. This may delete the local game, the guest identifier, the display name and the preferences on that device.",
  "xuquuqda.paragraphs.1":
    "Room data is erased automatically when the inactivity period ends. You can change your public name and profile picture on your account page, and you can also request account deletion there. To ask for access, correction or further information that your law allows, contact hi@shaxda.app. Guest play has no account, so private data sometimes cannot be attributed to you.",

  "shuruudaha.heading": "The service you are using",
  "shuruudaha.paragraphs.0":
    "By using Shaxda you accept these terms to the extent the law allows. If you do not accept them, do not use the game, the account or other parts of the service.",
  "shuruudaha.paragraphs.1":
    "The service provides a learning page, a two-player game on one device, online rooms where two people play, and an optional account signed in with Google that has a public name and a public page. It does not store guest games, and makes no promise that an unfinished room or game can be restored.",

  "isticmaal-fiican.heading": "Fair play and protecting the service",
  "isticmaal-fiican.paragraphs.0":
    "Use Shaxda lawfully, fairly and respectfully. You are responsible for the display name or public name you choose, the profile picture you choose, and the people you share a room link with.",
  "isticmaal-fiican.paragraphs.1":
    "You can report or block a player whose name or behaviour is inappropriate, from the player's profile or the game room. Guests and people without an account can send a report to hi@shaxda.app. We review reports within 48 hours, and we may change a name that breaks these terms.",
  "isticmaal-fiican.bullets.0":
    "Do not choose a display name or public name that is abusive, threatening or hateful, or that impersonates someone else.",
  "isticmaal-fiican.bullets.1":
    "Do not try to get around the security check, the request limits or the checking of game moves.",
  "isticmaal-fiican.bullets.2":
    "Do not disrupt the service, introduce harmful code, or try to enter a room or system you are not permitted to use.",
  "isticmaal-fiican.bullets.3":
    "Do not use the service for unlawful acts or to harm another person.",
  "isticmaal-fiican.notes.0":
    "Access to the service may be limited or withdrawn for a request, device or account that misuses the service or puts it at risk.",

  "milkiyadda.heading": "Culture, code and brand",
  "milkiyadda.paragraphs.0":
    "Shax and its traditional rules are Somali cultural heritage; this site does not claim to own the traditional game itself. The project's descriptions, code, design, images, sounds and brand may carry their own rights.",
  "milkiyadda.paragraphs.1":
    "All rights in the project's brand and assets are reserved. Do not copy or distribute project assets without permission, except where the law clearly allows it.",

  "dammaanad.heading": "Availability and limitation of liability",
  "dammaanad.paragraphs.0":
    "Shaxda is provided as it is and as available. There is no promise that the service will always work, be free of errors, be fully secure, or that room data can be restored.",
  "dammaanad.paragraphs.1":
    "To the extent the law allows, Shaxda Game PLC is not liable for indirect loss, lost data, interrupted games, or harm arising from using or being unable to use the service. This clause does not limit any liability that the law does not allow to be limited.",

  "isbeddel.heading": "Changes to this page and the service",
  "isbeddel.paragraphs.0":
    "This page may be updated when the service changes, a new service provider is used, or a relevant law changes. The date at the top will be changed when a new version is published.",
  "isbeddel.paragraphs.1":
    "If a change is significant, a visible notice may be added to the site. Whether continued use after a change counts as acceptance will depend on what the applicable law allows.",

  "xiriirka.heading": "Contact and governing law",
  "xiriirka.paragraphs.0":
    "Owner or operator of the service: Shaxda Game PLC. Send privacy questions, data requests or questions about these terms to hi@shaxda.app.",
  "xiriirka.paragraphs.1":
    "These terms do not remove any mandatory rights that the law where you are gives you.",
};
