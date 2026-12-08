// Darajo, profile, history, Adiga and the collection in the app.
// Fixes from docs/mobile/ui-ux-review.md. Somali only.
// TODO(translation-review): A native Somali speaker reviews every string in
// this file.
export const appRecords = {
  leaderboard: {
    /** The app shows the phone's local time, so there is no "(UTC)". */
    updatedAt: "La cusboonaysiiyay {time}",
  },
  adiga: {
    /** Small headings over the groups of rows on the Adiga tab. */
    sections: {
      games: "Ciyaartaada",
      settings: "Dejinta",
      help: "Caawin iyo sharci",
    },
    /** The account's block list, opened in place under settings. */
    blocked: {
      title: "Ciyaartoyda aad xannibtay",
      empty: "Cidna ma aadan xannibin.",
    },
  },
  collection: {
    /** Answers a tap on a locked board or stones: "Dheri" and its level. */
    lockedAt: "{name} waxaa furaya Heerka {n}.",
  },
} as const;
