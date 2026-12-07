import { releasedStores } from "./stores";

export function landingStructuredData(url: string, image: string) {
  const stores = releasedStores();
  const organizationId = `${url}#organization`;
  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": organizationId,
        name: "Shaxda",
        alternateName: "Shax",
        url,
        ...(stores && { sameAs: [stores.apple, stores.play] }),
      },
      {
        "@type": "WebSite",
        name: "Shaxda",
        alternateName: "Shax",
        url,
        inLanguage: "so",
        publisher: { "@id": organizationId },
      },
      {
        "@type": "VideoGame",
        name: "Shaxda",
        alternateName: "Shax",
        genre: "Board game",
        inLanguage: "so",
        url,
        image,
        isAccessibleForFree: true,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      },
      ...(stores
        ? [
            ["iOS", stores.apple],
            ["Android", stores.play],
          ].map(([operatingSystem, installUrl]) => ({
            "@type": "MobileApplication",
            name: "Shaxda",
            operatingSystem,
            installUrl,
            inLanguage: "so",
            applicationCategory: "GameApplication",
          }))
        : []),
    ],
  };
  const jsonLd = JSON.stringify(graph).replaceAll("<", "\\u003c");
  return `<script type="application/ld+json">${jsonLd}</script>`;
}
