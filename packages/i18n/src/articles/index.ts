import englishFaq from "./faq.en.md?raw";
import somaliFaq from "./faq.so.md?raw";
import englishGuide from "./shax-guide.en.md?raw";
import somaliGuide from "./shax-guide.so.md?raw";
import { parseArticle, type Article } from "./parser";

export * from "./parser";

function loadArticles(): Article[] {
  return [somaliGuide, englishGuide, somaliFaq, englishFaq].map(parseArticle);
}

// Served from @shaxda/i18n/articles so the app bundle never loads ?raw imports.
export const articles: Article[] = /* @__PURE__ */ loadArticles();
