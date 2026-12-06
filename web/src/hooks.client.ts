import type { ClientInit } from "@sveltejs/kit";
import { prerenderedGameMetaAttribute } from "$lib/site/metadata";

export const init: ClientInit = () => {
  // PageMeta owns the head once SvelteKit starts rendering the client-only page.
  document.head
    .querySelectorAll(`[${prerenderedGameMetaAttribute}]`)
    .forEach((tag) => tag.remove());
};
