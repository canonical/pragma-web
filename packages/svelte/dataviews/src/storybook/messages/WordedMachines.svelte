<script lang="ts">
  import {
    buildMachines,
    createMachineSource,
    readHostName,
  } from "@canonical/dataviews-core/testing";
  import { DataViews } from "../../lib/pattern/DataViews/index.js";
  import { DataViewsActionBar } from "../../lib/pattern/DataViewsActionBar/index.js";
  import { DataViewsFilters } from "../../lib/pattern/DataViewsFilters/index.js";
  import { DataViewsPagination } from "../../lib/pattern/DataViewsPagination/index.js";
  import { DataViewsSearch } from "../../lib/pattern/DataViewsSearch/index.js";
  import { DataViewsTable } from "../../lib/pattern/DataViewsTable/index.js";
  import createStoryProvider from "../createStoryProvider.js";
  import {
    ARABIC_LABELS,
    columns,
    FRENCH_LABELS,
    headedColumns,
    LOCALE_LABELS,
    LOCALE_MESSAGES,
    LOCALE_NAMES,
    LOCALES,
    OWN_WORDS,
    RTL_LOCALES,
    type StoryLocale,
  } from "./constants.js";

  const {
    words,
  }: {
    /** Whose words the story speaks, and how it is given them. */
    words: "own" | "french" | "standalone" | "arabic" | "switched";
  } = $props();

  // Built once, as an application builds its own: a hundred machines for the
  // Arabic record, so a page can hold every Arabic plural category.
  // svelte-ignore state_referenced_locally
  const provider = createStoryProvider(
    words === "arabic"
      ? {
          source: () => createMachineSource({ rows: buildMachines(100) }),
          query: "page=1&size=100",
        }
      : {
          query: words === "own" ? "q=nothing&page=1&size=5" : "page=1&size=5",
        },
  );
  // The locale is held by the story, not written to the page's `<html>`.
  let locale = $state<StoryLocale>("en");
  const own = $derived(LOCALE_NAMES[locale]);
</script>

{#if words === "own"}<DataViews {provider} messages={OWN_WORDS}><DataViewsSearch /><DataViewsTable {columns} label="Machines" /><DataViewsPagination sizes={[5, 10]} /></DataViews>{:else if words === "french"}<div lang="fr"><DataViews {provider} messages={LOCALE_MESSAGES.fr} labels={FRENCH_LABELS}><DataViewsSearch /><DataViewsFilters /><DataViewsTable {columns} label="Machines" selectable getRowLabel={readHostName} /><DataViewsPagination sizes={[5, 10]} /><DataViewsActionBar /></DataViews></div>{:else if words === "standalone"}<div lang="fr"><DataViewsTable {provider} {columns} label="Machines" messages={LOCALE_MESSAGES.fr} labels={FRENCH_LABELS} /><DataViewsPagination {provider} sizes={[5, 10]} messages={LOCALE_MESSAGES.fr} labels={FRENCH_LABELS} /></div>{:else if words === "arabic"}<div lang="ar" dir="rtl"><DataViews {provider} messages={LOCALE_MESSAGES.ar} labels={ARABIC_LABELS}><DataViewsSearch /><DataViewsTable columns={headedColumns} label="الأجهزة" selectable /><DataViewsPagination sizes={[5, 100]} /><DataViewsActionBar /></DataViews></div>{:else}<div lang={locale} dir={RTL_LOCALES.includes(locale) ? "rtl" : "ltr"}><fieldset aria-label={own.language}>{#each LOCALES as option (option.locale)}<button type="button" lang={option.locale} aria-pressed={locale === option.locale} onclick={() => { locale = option.locale; }}>{option.name}</button>{/each}</fieldset><DataViews {provider} messages={LOCALE_MESSAGES[locale]} labels={LOCALE_LABELS[locale]}><DataViewsSearch /><DataViewsTable columns={headedColumns} label={own.table} selectable /><DataViewsPagination sizes={[5, 10]} /></DataViews></div>{/if}

<!-- @component
The machines in the words a story gives them: a few messages reworded, a
whole French or Arabic record, parts that each take their own, or a switch
between three locales.
-->
