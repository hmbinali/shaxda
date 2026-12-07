import type { ClientInit } from "@sveltejs/kit";

// The two CSR-only routes mount a fresh PageMeta. Release the static preview
// before that mount so client navigation can replace the entire page head.
export const init: ClientInit = () => {
  const start = document.head.querySelector("#game-head-start");
  const end = document.head.querySelector("#game-head-end");
  if (start && end) {
    const preview = document.createRange();
    preview.setStartBefore(start);
    preview.setEndAfter(end);
    preview.deleteContents();
  }
};
