<script lang="ts">
  import { afterNavigate } from "$app/navigation";
  import { pageLanguage } from "$lib/site/pageLanguage";
  import { page } from "$app/state";
  import { onMount } from "svelte";
  import ActiveBeacon from "$lib/analytics/ActiveBeacon.svelte";
  import StoreLinks from "$lib/landing/StoreLinks.svelte";
  import type { ActiveIdentity } from "@shaxda/shared/analytics/events";
  import AnalyticsBeacon from "$lib/analytics/AnalyticsBeacon.svelte";
  import AppTopBar from "$lib/components/AppTopBar.svelte";
  import PwaNotices from "$lib/components/PwaNotices.svelte";
  import { createPwaController, setPwaController } from "$lib/pwa/pwa.svelte";
  import { createAppShell, setAppShell } from "$lib/shell/appShell.svelte";
  import { siteContent } from "@shaxda/i18n";
  import "../app.css";

  let { children, data } = $props();

  const showStoreLinks = $derived(
    page.route.id === "/learn" ||
      page.route.id === "/local" ||
      page.route.id === "/match/[id]" ||
      page.route.id === "/u/[username]" ||
      (page.route.id === "/online" && page.url.searchParams.has("room")),
  );

  const activeIdentity = $derived<ActiveIdentity | undefined>(
    page.route.id === "/local" || page.route.id === "/online"
      ? undefined
      : data.account?.status === "complete"
        ? `account:${data.account.username}`
        : data.account?.status === "incomplete"
          ? "account"
          : "guest",
  );

  const pwa = createPwaController();
  const shell = createAppShell();
  setPwaController(pwa);
  setAppShell(shell);
  afterNavigate(() => {
    document.documentElement.lang = pageLanguage(page.url.pathname);
  });

  onMount(() => {
    const cleanupBrowser = pwa.startBrowser({
      window,
      navigator,
      storage: window.localStorage,
    });
    let mounted = true;
    let reloadAfterControllerChange = false;
    let reloading = false;

    const reloadForUpdate = () => {
      if (reloading) {
        return;
      }

      reloading = true;
      window.location.reload();
    };

    const handleControllerChange = () => {
      if (reloadAfterControllerChange) {
        reloadForUpdate();
      }
    };

    navigator.serviceWorker?.addEventListener(
      "controllerchange",
      handleControllerChange,
    );

    if ("serviceWorker" in navigator) {
      void registerServiceWorker();
    }

    return () => {
      mounted = false;
      cleanupBrowser();
      navigator.serviceWorker?.removeEventListener(
        "controllerchange",
        handleControllerChange,
      );
    };

    async function registerServiceWorker(): Promise<void> {
      try {
        const registration = await navigator.serviceWorker.register("/sw.js", {
          scope: "/",
        });

        if (!mounted) {
          return;
        }

        pwa.setUpdateServiceWorker(async () => {
          reloadAfterControllerChange = true;

          if (registration.waiting !== null) {
            registration.waiting.postMessage({ type: "SKIP_WAITING" });
            return;
          }

          if (pwa.status.needRefresh) {
            reloadForUpdate();
            return;
          }

          await registration.update();
        });

        if (registration.waiting !== null) {
          pwa.setNeedRefresh(true);
        }

        registration.addEventListener("updatefound", () => {
          const worker = registration.installing;

          worker?.addEventListener("statechange", () => {
            if (!mounted || worker.state !== "installed") {
              return;
            }

            if (navigator.serviceWorker.controller !== null) {
              pwa.setNeedRefresh(true);
            } else {
              pwa.setOfflineReady(true);
            }
          });
        });
      } catch (error) {
        console.error(error);
      }
    }
  });
</script>

<AnalyticsBeacon />
<ActiveBeacon identity={activeIdentity} />

<div class="flex h-dvh flex-col overflow-hidden bg-board-50 text-board-900">
  <div class="flex min-h-0 flex-1 flex-col" data-testid="shell-background">
    <a
      lang="so"
      href="#main-content"
      class="fixed left-3 top-3 z-50 -translate-y-24 rounded-lg bg-board-900 px-4 py-2 text-sm font-semibold text-board-50 outline-none transition-transform focus:translate-y-0 focus:ring-2 focus:ring-focus focus:ring-offset-2 motion-reduce:transition-none"
    >
      {siteContent.so.topBar.skipToContent}
    </a>
    <!-- The shell is Somali even on the English discovery pages (D1). -->
    <div lang="so" class="contents">
      <PwaNotices />
      <AppTopBar pathname={page.url.pathname} account={data.account} />
    </div>
    <!-- svelte-ignore a11y_no_noninteractive_tabindex (the independently scrolling main region must be keyboard reachable) -->
    <!-- `relative` is load-bearing: without a positioned ancestor, absolutely
         positioned descendants (Tailwind's `sr-only`, board overlays) resolve
         against the initial containing block, escape this scroller's clip, and
         grow the document so the browser paints a second scrollbar over empty
         space. -->
    <main
      id="main-content"
      tabindex="0"
      class="relative min-w-0 flex-1 overflow-y-auto"
    >
      {@render children()}
      {#if showStoreLinks}
        <StoreLinks class="justify-center px-4 py-5" />
      {/if}
    </main>
  </div>
</div>
