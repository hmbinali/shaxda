<script lang="ts">
  import {
    absoluteUrl,
    jsonLdScript,
    pageMetaTags,
    type PageMetadata,
  } from "$lib/site/metadata";

  let {
    alternates,
    structuredData,
    ...metadata
  }: PageMetadata & {
    alternates?: Record<string, string>;
    structuredData?: object;
  } = $props();

  const tags = $derived(pageMetaTags(metadata));
</script>

<svelte:head>
  <title>{tags.pageTitle}</title>
  <link rel="canonical" href={tags.canonicalUrl} />

  {#each Object.entries(tags.named) as [name, content] (name)}
    <meta {name} {content} />
  {/each}
  {#each Object.entries(tags.openGraph) as [property, content] (property)}
    <meta {property} {content} />
  {/each}

  {#if alternates}
    {#each Object.entries(alternates) as [lang, alternatePath] (lang)}
      <link rel="alternate" hreflang={lang} href={absoluteUrl(alternatePath)} />
    {/each}
  {/if}
  {#if structuredData}
    <!-- eslint-disable-next-line svelte/no-at-html-tags -- JSON-LD escapes every < before insertion into the script. -->
    {@html jsonLdScript(structuredData)}
  {/if}
</svelte:head>
