// UGC safety copy: reports, blocks and the operator page.
// docs/mobile/release/ugc-safety.md §4–§6. Somali only.
// TODO(translation-review): every string here is new; it is listed in the
// paperwork Somali review pack, marked "new".

export const CONTACT_EMAIL = "hi@shaxda.app";
export const ACCEPTABLE_USE_URL = "https://shaxda.app/legal#isticmaal-fiican";

// TODO(translation-review): new (UGC safety).
export const reportReasons = {
  name: "Magac aan habboonayn",
  behaviour: "Dhaqan xun",
  other: "Wax kale",
} as const;

// TODO(translation-review): new (UGC safety).
export const moderation = {
  /** Opens the action sheet under the opponent's seat. */
  playerActions: "Ciyaaryahankan",
  report: "Ka warbixi",
  block: "Xannib",
  cancel: "Jooji",
  reasonTitle: "Maxaad uga warbixinaysaa?",
  reasons: reportReasons,
  reportReceived: "Mahadsanid. Warbixintaada waan helnay.",
  reportLimit: "Warbixinno badan ayaad maanta dirtay. Isku day berri.",
  /** Guests and signed-out players report through an email draft. */
  reportByEmail: `Warbixinta waxaa lagu diraa iimayl: ${CONTACT_EMAIL}`,
  /** Email draft subject; the app fills in {name} and {room}. */
  emailSubject: "Warbixin ciyaaryahan: {name}",
  emailSubjectRoom: "Warbixin ciyaaryahan: {name} (qolka {room})",
  blockTitle: "Ma xannibaysaa ciyaaryahankan?",
  blockBody:
    "Magaciisa waa la qarin doonaa, kulan kale lama ciyaari doono, qolkana waad ka bixi doontaa.",
  blockLimit: "Waxaad gaartay xadka ciyaartoyda aad xannibi karto.",
  blockedName: "Ciyaaryahan la xannibay",
  blockedProfile: "Waad xannibtay",
  unblock: "Ka qaad xannibaadda",
  /** Shown when a blocked account takes the other seat before play. */
  blockedJoined:
    "Ciyaaryahan aad xannibtay ayaa qolka soo galay, markaa waad ka baxday.",
  consent: "Markaad sii wadato, waxaad oggolaatay shuruudaha",
  consentLink: "Shuruudaha isticmaalka",
  contact: "Nala soo xiriir",
} as const;

// TODO(translation-review): new (UGC safety).
export const adminReports = {
  title: "Warbixinnada ciyaartoyda",
  intro:
    "Warbixinnada furan, ciyaaryahan kasta mar. Ka jawaab 48 saac gudahood.",
  empty: "Ma jiraan warbixinno furan.",
  account: "Akoon",
  guest: "Marti",
  room: "Qolka",
  reportedAs: "Magaca la soo sheegay",
  count: "Tirada",
  reasons: "Sababaha",
  reasonLabels: reportReasons,
  firstAt: "Kii ugu horreeyey",
  lastAt: "Kii ugu dambeeyey",
  dismiss: "Iska dhaaf",
  rename: "Magaca beddel",
  dismissed: "Warbixinnadii waa la iska dhaafay.",
  renamed: "Magaca cusub waa",
  invalid: "Codsigan lama aqbali karo.",
  missing: "Akoonkan lama helin.",
} as const;
