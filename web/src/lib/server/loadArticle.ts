import { articles } from "@shaxda/i18n/articles";
import type { ServerLoadEvent } from "@sveltejs/kit";

export function loadArticle({ route }: Pick<ServerLoadEvent, "route">) {
  const article = articles.find(({ path }) => path === route.id);
  if (!article) throw new Error(`Missing article for route ${route.id}`);
  const related = articles
    .filter(({ lang, path }) => lang === article.lang && path !== article.path)
    .map(({ path, title }) => ({ path, title }));
  return { article: { ...article, related } };
}
