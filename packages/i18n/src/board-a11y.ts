// Screen-reader copy for the mobile board (L1 accessibility). Kept apart from
// `messages` so parallel copy work does not collide.
export const boardA11y = {
  // TODO(translation-review): Spoken after a stone is chosen, before the list of points it may move to.
  legalTargets: "Meelaha uu u dhaqaaqi karo",
  // TODO(translation-review): Spoken when the player cancels a chosen stone.
  selectionCleared: "Doorashada waa laga noqday.",
} as const;
