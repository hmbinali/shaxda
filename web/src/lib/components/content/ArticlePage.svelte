<script lang="ts">
  import { resolve } from "$app/paths";
  import { siteContent } from "@shaxda/i18n";
  import type { Article, ArticleLink, InlinePart } from "@shaxda/i18n/articles";
  import PageMeta from "$components/PageMeta.svelte";
  import { articleMetadata } from "$lib/site/articleMetadata";

  let {
    article,
  }: { article: Article & { related: Pick<Article, "path" | "title">[] } } =
    $props();
  const linkClass =
    "text-red-800 underline decoration-red-800/50 underline-offset-2 hover:decoration-current focus-visible:outline-2";
  const intro = $derived(
    article.blocks[0]?.kind === "paragraph" ? article.blocks[0] : undefined,
  );
</script>

{#snippet articleLink(item: ArticleLink)}
  {#if item.href.startsWith("/")}
    <a class={linkClass} href={resolve(item.href as "/")}>{item.text}</a>
  {:else}
    <a class={linkClass} rel="external" href={item.href}>{item.text}</a>
  {/if}
{/snippet}

{#snippet inline(parts: InlinePart[])}
  {#each parts as part, i (i)}
    {#if part.kind === "bold"}
      <strong>{part.text}</strong>
    {:else if part.kind === "link"}
      {@render articleLink(part)}
    {:else if part.kind === "citation"}
      <sup
        ><a class={linkClass} href={`#source-${part.number}`}>[{part.number}]</a
        ></sup
      >
    {:else}
      {part.text}
    {/if}
  {/each}
{/snippet}

<PageMeta
  title={article.title}
  description={article.description}
  path={article.path}
  {...articleMetadata(article)}
/>

<article class="min-w-0 break-words" lang={article.lang}>
  <header class="border-b border-board-700/15 bg-white/35">
    <div class="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <h1 id={article.heading.id} class="text-4xl font-semibold sm:text-6xl">
        {@render inline(article.heading.parts)}
      </h1>
      {#if intro}
        <p class="mt-5 max-w-3xl text-lg leading-8 text-board-700">
          {@render inline(intro.parts)}
        </p>
      {/if}
    </div>
  </header>

  <div class="mx-auto max-w-4xl px-4 pb-12 sm:px-6 lg:px-8">
    <div class="max-w-[65ch] text-base leading-8 text-board-700">
      {#each article.blocks.slice(intro ? 1 : 0) as block, index (index)}
        {#if block.kind === "heading"}
          {#if block.level === 2}
            <h2
              id={block.id}
              class="mt-10 text-3xl font-semibold text-board-900"
            >
              {@render inline(block.parts)}
            </h2>
          {:else}
            <h3 id={block.id} class="mt-8 text-xl font-semibold text-board-900">
              {@render inline(block.parts)}
            </h3>
          {/if}
        {:else if block.kind === "paragraph"}
          <p class="mt-4">{@render inline(block.parts)}</p>
        {:else if block.kind === "list"}
          <svelte:element
            this={block.ordered ? "ol" : "ul"}
            class={`mt-5 grid gap-2 pl-6 ${block.ordered ? "list-decimal" : "list-disc"}`}
          >
            {#each block.items as item, i (i)}
              <li>{@render inline(item)}</li>
            {/each}
          </svelte:element>
        {:else if block.kind === "sources"}
          <h2 id={block.id} class="mt-10 text-3xl font-semibold text-board-900">
            {block.label}
          </h2>
          <ol class="mt-5 grid list-decimal gap-2 pl-6">
            {#each block.items as item, i (i)}
              <li id={`source-${i + 1}`}>
                {@render articleLink(item)}
              </li>
            {/each}
          </ol>
        {:else if block.kind === "updated"}
          <p class="mt-8 text-sm">
            {block.label}
            <time datetime={article.updated}>{block.dateText}</time>
          </p>
        {/if}
      {/each}
      {#if article.related.length}
        <nav aria-labelledby="related-articles">
          <h2
            id="related-articles"
            class="mt-10 text-3xl font-semibold text-board-900"
          >
            {article.lang === "so"
              ? siteContent.so.nav.relatedArticles
              : "More about Shax"}
          </h2>
          <ul class="mt-5 grid list-disc gap-2 pl-6">
            {#each article.related as item (item.path)}
              <li>
                <a class={linkClass} href={resolve(item.path as "/")}
                  >{item.title}</a
                >
              </li>
            {/each}
          </ul>
        </nav>
      {/if}
    </div>
  </div>
</article>
