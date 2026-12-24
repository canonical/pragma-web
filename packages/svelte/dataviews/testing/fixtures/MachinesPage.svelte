<script lang="ts">
  import { DataViews } from "../../src/lib/pattern/DataViews/index.js";
  import { DataViewsPagination } from "../../src/lib/pattern/DataViewsPagination/index.js";
  import { DataViewsTable } from "../../src/lib/pattern/DataViewsTable/index.js";
  import {
    columns,
    markedHeading,
    markedStatus,
    otherColumns,
    shoutedStatus,
  } from "./cells.fixtures.svelte";
  import type { FixtureProvider } from "./types.js";

  const {
    provider,
    content = "shouted",
    headed = false,
    twice = false,
    nested = false,
  }: {
    provider: FixtureProvider;
    /** What draws the status: a cell, another list's cell, or nothing. */
    content?: "shouted" | "both" | "foreign" | "none" | undefined;
    /** Draws the status's heading in place of its text. */
    headed?: boolean | undefined;
    /** Draws a second table over the same list, with a cell of its own. */
    twice?: boolean | undefined;
    /** Draws a table over the same list inside each owner's cell. */
    nested?: boolean | undefined;
  } = $props();
</script>

<DataViews {provider}>
  <DataViewsTable {columns} id="machines" label="Machines" selectable>
    {#if content === "shouted" || content === "both"}<columns.Content column="status" cell={shoutedStatus} />{/if}
    {#if content === "both"}<columns.Content column="status" cell={markedStatus} />{/if}
    {#if content === "foreign"}<otherColumns.Content column="status" cell={markedStatus} />{/if}
    {#if headed}<columns.Content column="status" header={markedHeading} />{/if}
    {#if nested}<columns.Content column="owner">{#snippet cell({ rowId })}<DataViewsTable {columns} label="Inside {rowId}" />{/snippet}</columns.Content>{/if}
  </DataViewsTable>
  {#if twice}<DataViewsTable {columns} label="Again"><columns.Content column="status" cell={markedStatus} /></DataViewsTable>{/if}
  <DataViewsPagination sizes={[5, 10]} />
</DataViews>

<!-- @component
A page an application might write: a root around a selectable table whose
status the application draws, and the pagination beside it.
-->
