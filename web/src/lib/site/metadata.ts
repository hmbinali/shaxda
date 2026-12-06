import { messages, siteContent } from "@shaxda/i18n";
import { appMetadata } from "@shaxda/shared";

export const fallbackSiteOrigin = "https://shaxda.example";
export const ogImagePath = "/og-image.png";
export const prerenderedGameMetaAttribute = "data-prerendered-game-meta";

export type PageMetadata = {
  title: string;
  description: string;
  path: string;
  ogType?: "website" | "article";
  locale?: string;
};

export const gamePageMetadata = {
  local: {
    title: messages.so.localGame.title,
    description: messages.so.localGame.description,
    path: "/local",
    locale: "so_SO",
  },
  online: {
    title: messages.so.onlineGame.title,
    description: messages.so.onlineGame.description,
    path: "/online",
    locale: "so_SO",
  },
} satisfies Record<string, PageMetadata>;

export function siteOrigin(): string {
  const configuredOrigin = import.meta.env.PUBLIC_SITE_ORIGIN?.trim();
  const origin =
    configuredOrigin && configuredOrigin.length > 0
      ? configuredOrigin
      : fallbackSiteOrigin;

  return origin.replace(/\/+$/, "");
}

export function absoluteUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;

  return `${siteOrigin()}${normalizedPath}`;
}

export function pageMetaTags({
  title,
  description,
  path,
  ogType = "website",
  locale = "so_SO",
}: PageMetadata) {
  const pageTitle =
    ogType === "article" || title === appMetadata.name
      ? title
      : `${title} | ${appMetadata.name}`;
  const canonicalUrl = absoluteUrl(path);
  const imageUrl = absoluteUrl(ogImagePath);
  const imageAlt = siteContent.so.metadata.ogImageAlt;

  return {
    pageTitle,
    canonicalUrl,
    named: {
      description,
      "twitter:card": "summary_large_image",
      "twitter:title": pageTitle,
      "twitter:description": description,
      "twitter:image": imageUrl,
      "twitter:image:alt": imageAlt,
    },
    openGraph: {
      "og:type": ogType,
      "og:locale": locale,
      "og:site_name": appMetadata.name,
      "og:title": pageTitle,
      "og:description": description,
      "og:url": canonicalUrl,
      "og:image": imageUrl,
      "og:image:width": "1200",
      "og:image:height": "630",
      "og:image:type": "image/png",
      "og:image:alt": imageAlt,
    },
  };
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
}

export function renderGameHead(pathname: string): string {
  const page = Object.values(gamePageMetadata).find(
    (page) => page.path === pathname,
  );
  if (!page) return "";

  const { pageTitle, canonicalUrl, named, openGraph } = pageMetaTags(page);
  const marker = prerenderedGameMetaAttribute;
  return [
    `<title ${marker}>${escapeHtml(pageTitle)}</title>`,
    `<link ${marker} rel="canonical" href="${escapeHtml(canonicalUrl)}">`,
    ...Object.entries(named).map(
      ([name, value]) =>
        `<meta ${marker} name="${name}" content="${escapeHtml(value)}">`,
    ),
    ...Object.entries(openGraph).map(
      ([property, value]) =>
        `<meta ${marker} property="${property}" content="${escapeHtml(value)}">`,
    ),
  ].join("\n");
}

export function siteStructuredData() {
  const name = appMetadata.name;
  const url = absoluteUrl("/");
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", name, url },
      {
        "@type": "Organization",
        name,
        alternateName: "Shax",
        url,
        logo: absoluteUrl("/icon-512.png"),
        email: "hi@shaxda.app",
      },
      {
        "@type": "VideoGame",
        name,
        url,
        genre: "Board game",
        inLanguage: "so",
        gamePlatform: "Web browser",
        playMode: "https://schema.org/MultiPlayer",
        offers: { "@type": "Offer", price: 0, priceCurrency: "USD", url },
      },
    ],
  };
}

export function jsonLdScript(data: object): string {
  const json = JSON.stringify(data).replaceAll("<", "\\u003c");
  return `<script type="application/ld+json">${json}</script>`;
}
