// Game screens in the app: result sheet, leaving a game, the computer.
// Fixes from docs/mobile/ui-ux-review.md. Somali only.
// TODO(translation-review): A native Somali speaker reviews every string in
// this file.
export const appGame = {
  result: {
    /** Closes the result sheet so the final position can be seen. */
    hide: "Qari natiijada",
    /** Brings the result sheet back. */
    show: "Muuji natiijada",
  },
  computer: {
    /** On the computer's seat while it chooses its move. */
    thinking: "Wuu fekerayaa…",
    /** The computer's name on its seat. */
    name: "Kombiyuutar",
    /** Heading of the level picker. */
    pickLevel: "Dooro heerka",
    levels: {
      fudud: {
        name: "Fudud",
        hint: "Ku habboon haddii aad ciyaarta baranayso.",
      },
      adag: {
        name: "Adag",
        hint: "Tartan adag oo u baahan feker.",
      },
    },
  },
  home: {
    /** A row on Home that reopens an unfinished game. */
    continueGame: "Sii wad ciyaartaada",
  },
  moderation: {
    /** Shown after a block, before the player leaves the room. */
    blocked: "Ciyaaryahanka waa la xannibay.",
    /** Copies the report email address when no mail app can open. */
    copyAddress: "Koobi garee cinwaanka",
    close: "Xir",
  },
} as const;
