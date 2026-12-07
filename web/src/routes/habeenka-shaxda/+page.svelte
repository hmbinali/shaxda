<script lang="ts">
  import ArticlePage from "$lib/components/content/ArticlePage.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

<ArticlePage article={data.article} />
