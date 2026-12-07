<script lang="ts">
  import ButtonLink from "$components/ui/ButtonLink.svelte";
  import { releasedStores } from "./stores";

  let { class: className = "" }: { class?: string } = $props();
  const stores = releasedStores();
</script>

<svelte:head>
  {#if stores}
    <meta name="apple-itunes-app" content={`app-id=${stores.id}`} />
  {/if}
</svelte:head>

{#if stores}
  <!-- TODO(translation-review): Somali download actions for the two stores. -->
  <div class={["flex flex-wrap gap-3", className]}>
    <ButtonLink variant="primary" href={stores.apple}
      >Ka hel App Store</ButtonLink
    >
    <ButtonLink variant="primary" href={stores.play}
      >Ka hel Google Play</ButtonLink
    >
  </div>
{/if}
