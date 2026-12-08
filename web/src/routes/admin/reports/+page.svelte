<script lang="ts">
  import { enhance } from "$app/forms";
  import { formatSomaliDate } from "@shaxda/i18n";
  import { adminReports as copy } from "@shaxda/i18n/moderation";
  import type { ActionData, PageData } from "./$types";

  let { data, form }: { data: PageData; form: ActionData } = $props();
</script>

<svelte:head>
  <title>{copy.title} | Shaxda</title>
  <meta name="robots" content="noindex" />
</svelte:head>

<div class="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6">
  <header class="space-y-2">
    <h1 class="text-3xl font-semibold">{copy.title}</h1>
    <p>{copy.intro}</p>
  </header>

  {#if form && "done" in form}
    <p role="status" class="font-semibold">
      {form.done === "dismissed"
        ? copy.dismissed
        : `${copy.renamed} ${form.username}.`}
    </p>
  {:else if form && "error" in form}
    <p role="alert" class="font-semibold text-board-800">
      {form.error === "missing" ? copy.missing : copy.invalid}
    </p>
  {/if}

  {#if data.groups.length === 0}
    <p>{copy.empty}</p>
  {:else}
    <ul class="space-y-4">
      {#each data.groups as group (group.key)}
        <li class="space-y-2 border-b border-board-200 pb-4">
          <h2 class="text-lg font-semibold">
            {group.kind === "account" ? copy.account : copy.guest}:
            {group.currentName ?? "—"}
          </h2>
          <dl
            class="grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[max-content_1fr]"
          >
            {#if group.kind === "guest"}
              <dt>{copy.room}</dt>
              <dd>{group.roomCode}</dd>
            {:else if group.reportedName !== group.currentName}
              <dt>{copy.reportedAs}</dt>
              <dd>{group.reportedName}</dd>
            {/if}
            <dt>{copy.count}</dt>
            <dd class="tabular-nums">{group.count}</dd>
            <dt>{copy.reasons}</dt>
            <dd>
              {group.reasons
                .map((reason) => copy.reasonLabels[reason])
                .join(", ")}
            </dd>
            <dt>{copy.firstAt}</dt>
            <dd>{formatSomaliDate(group.firstAt, { time: true })} UTC</dd>
            <dt>{copy.lastAt}</dt>
            <dd>{formatSomaliDate(group.lastAt, { time: true })} UTC</dd>
          </dl>
          <div class="flex gap-3">
            <form method="POST" action="?/dismiss" use:enhance>
              <input type="hidden" name="key" value={group.key} />
              <button type="submit" class="underline">{copy.dismiss}</button>
            </form>
            {#if group.kind === "account"}
              <form method="POST" action="?/rename" use:enhance>
                <input type="hidden" name="key" value={group.key} />
                <button type="submit" class="underline">{copy.rename}</button>
              </form>
            {/if}
          </div>
        </li>
      {/each}
    </ul>
  {/if}
</div>
