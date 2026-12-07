import { plainText, type Article } from "@shaxda/i18n/articles";
import { absoluteUrl } from "./metadata";

function faqQuestions(article: Article) {
  const questions: {
    "@type": "Question";
    name: string;
    acceptedAnswer: { "@type": "Answer"; text: string };
  }[] = [];
  for (const block of article.blocks) {
    if (block.kind === "heading" && block.level === 2) {
      questions.push({
        "@type": "Question",
        name: plainText(block.parts),
        acceptedAnswer: { "@type": "Answer", text: "" },
      });
      continue;
    }
    const question = questions.at(-1);
    if (!question || block.kind === "updated" || block.kind === "sources")
      continue;
    const text =
      block.kind === "list"
        ? block.items.map(plainText).join(" ")
        : plainText(block.parts);
    question.acceptedAnswer.text = [question.acceptedAnswer.text, text]
      .filter(Boolean)
      .join(" ");
  }
  return questions;
}

export function articleMetadata(article: Article) {
  const so = article.lang === "so" ? article.path : article.pair;
  const en = article.lang === "en" ? article.path : article.pair;
  return {
    ogType: "article" as const,
    locale: article.lang === "so" ? "so_SO" : "en_US",
    alternates: article.pair ? { so, en, "x-default": so } : undefined,
    structuredData: {
      "@context": "https://schema.org",
      inLanguage: article.lang,
      ...(article.slug === "faq"
        ? {
            "@type": "FAQPage",
            mainEntity: faqQuestions(article),
          }
        : {
            "@type": "Article",
            headline: plainText(article.heading.parts),
            description: article.description,
            dateModified: article.updated,
            mainEntityOfPage: absoluteUrl(article.path),
            publisher: { "@type": "Organization", name: "Shaxda" },
          }),
    },
  };
}
