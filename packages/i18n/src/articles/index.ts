import { drafts } from "./drafts";
import { parseArticle, type Article } from "./parser";

export * from "./parser";

function loadArticles(): Article[] {
  return drafts.map(parseArticle);
}

// Served from @shaxda/i18n/articles so the app bundle never loads ?raw imports.
export const articles: Article[] = /* @__PURE__ */ loadArticles();
