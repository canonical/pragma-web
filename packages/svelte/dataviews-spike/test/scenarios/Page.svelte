<script lang="ts">
  import type { Scenario } from "@canonical/dataviews-core/testing";
  import {
    DataTableSettingsMenu,
    DataViews,
    DataViewsFilters,
    DataViewsPagination,
    DataViewsQueryBar,
    DataViewsSavedViews,
    DataViewsSortPanel,
    DataViewsTable,
  } from "../../src/lib/index.js";

  let {
    provider,
    parts,
    messages,
  }: Parameters<Parameters<Scenario["run"]>[0]>[0] = $props();

  /** The scenarios name a field column by its id alone. */
  const readColumns = (columns: unknown) =>
    (columns as readonly { id: string; field?: string }[]).map((column) => ({
      field: column.id,
      ...column,
    }));
  // The one place where data becomes the props of whichever part it names.
  // biome-ignore lint/suspicious/noExplicitAny: a scenario's part is data
  const read = (part: Readonly<Record<string, unknown>>): any => part;
</script>

{#snippet settingsMenu()}<DataTableSettingsMenu />{/snippet}

<DataViews {provider} {messages}>
  {#each parts as part, at (at)}
    {@const { part: name, columns, settings, ...props } = read(part)}
    {#if name === "Table"}
      <DataViewsTable
        {...props}
        columns={readColumns(columns) as never}
        settings={settings ? settingsMenu : undefined}
      />
    {:else if name === "Filters"}
      <DataViewsFilters {...props} />
    {:else if name === "QueryBar"}
      <DataViewsQueryBar {...props} />
    {:else if name === "SavedViews"}
      <DataViewsSavedViews {...props} />
    {:else if name === "SortPanel"}
      <DataViewsSortPanel {...props} />
    {:else if name === "Pagination"}
      <DataViewsPagination {...props} />
    {:else}
      {(() => {
        throw new Error(`no part ${name} in Svelte`);
      })()}
    {/if}
  {/each}
</DataViews>
