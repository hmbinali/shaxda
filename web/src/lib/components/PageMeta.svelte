<script lang="ts">
  import { appMetadata } from "@shaxda/shared";
  import { siteContent } from "@shaxda/i18n";
  import { absoluteUrl, ogImagePath, jsonLdScript } from "$lib/site/metadata";

  let {
    title,
    description,
    path,
    noindex = false,
    ogType = "website",
    locale,
    alternates,
    structuredData,
  }: {
    title: string;
    description: string;
    path: string;
    noindex?: boolean;
    ogType?: "website" | "article";
    locale?: string;
    alternates?: Record<string, string>;
    structuredData?: object;
  } = $props();

  const pageTitle = $derived(
    ogType === "article" || title === appMetadata.name
      ? title
      : `${title} | ${appMetadata.name}`,
  );
  const canonicalUrl = $derived(absoluteUrl(path));
  const imageUrl = $derived(absoluteUrl(ogImagePath));
  const imageAlt = siteContent.so.metadata.ogImageAlt;
</script>

<svelte:head>
  <title>{pageTitle}</title>
  <meta name="description" content={description} />
  {#if noindex}<meta name="robots" content="noindex" />{/if}
  <link rel="canonical" href={canonicalUrl} />

  {#if alternates}
    {#each Object.entries(alternates) as [lang, alternatePath] (lang)}
      <link rel="alternate" hreflang={lang} href={absoluteUrl(alternatePath)} />
    {/each}
  {/if}
  {#if structuredData}
    <!-- eslint-disable-next-line svelte/no-at-html-tags -- JSON-LD escapes every < before insertion into the script. -->
    {@html jsonLdScript(structuredData)}
  {/if}
  <meta property="og:type" content={ogType} />
  {#if locale}<meta property="og:locale" content={locale} />{/if}
  <meta property="og:site_name" content={appMetadata.name} />
  <meta property="og:title" content={pageTitle} />
  <meta property="og:description" content={description} />
  <meta property="og:url" content={canonicalUrl} />
  <meta property="og:image" content={imageUrl} />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:type" content="image/png" />
  <meta property="og:image:alt" content={imageAlt} />

  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content={pageTitle} />
  <meta name="twitter:description" content={description} />
  <meta name="twitter:image" content={imageUrl} />
  <meta name="twitter:image:alt" content={imageAlt} />
</svelte:head>
