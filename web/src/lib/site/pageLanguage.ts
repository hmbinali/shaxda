const englishArticlePaths = new Set(["/shax-board-game", "/faq"]);

export function pageLanguage(pathname: string): "en" | "so" {
  return englishArticlePaths.has(pathname.replace(/\/$/, "")) ? "en" : "so";
}
