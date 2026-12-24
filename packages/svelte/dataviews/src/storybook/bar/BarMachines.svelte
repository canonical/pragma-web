<script lang="ts" module>
  import {
    createArraySource,
    createDataViewsProvider,
    createMemoryNavigation,
    createWindowNavigation,
  } from "@canonical/dataviews-core";
  import {
    barMachineCollection,
    barMachines,
    pooledMachineCollection,
    pooledMachines,
  } from "@canonical/dataviews-core/testing";
  import { createColumns } from "../../lib/columns/index.js";
  import { DataViews } from "../../lib/pattern/DataViews/index.js";
  import { DataViewsActionBar } from "../../lib/pattern/DataViewsActionBar/index.js";
  import { DataViewsQueryBar } from "../../lib/pattern/DataViewsQueryBar/index.js";
  import { DataViewsTable } from "../../lib/pattern/DataViewsTable/index.js";
  import { BAR_COLUMN_DECLARATIONS } from "./constants.js";
  import startFrameAt from "./startFrameAt.js";
  import type { BarConfig, BarStoryArgs } from "./types.js";

  /** The bar machines' columns. */
  const columns = createColumns({
    collection: barMachineCollection,
    columns: BAR_COLUMN_DECLARATIONS,
  });
  /** The same columns over the pooled machines, as their table checks. */
  const pooledColumns = createColumns({
    collection: pooledMachineCollection,
    columns: BAR_COLUMN_DECLARATIONS,
  });
</script>

<script lang="ts">
  const {
    query,
    inlineSize,
    withOutsideChange = false,
    withHistory = false,
    params,
    withPools = false,
    selected,
    messages,
    ...bar
  }: BarStoryArgs & BarConfig = $props();

  // The address a story keeps its query in starts on the story's own.
  // svelte-ignore state_referenced_locally
  if (withHistory) startFrameAt(query ?? "");
  // svelte-ignore state_referenced_locally
  const navigation = {
    ...(withHistory ? { navigation: createWindowNavigation() } : {}),
    ...(params === undefined
      ? {}
      : { navigation: createMemoryNavigation({ params }) }),
    ...(query === undefined ? {} : { initialState: { query } }),
  };
  // Built once, as an application builds its own: over the machines, or over
  // the same machines with a pool each.
  // svelte-ignore state_referenced_locally
  const createMachines = () =>
    createDataViewsProvider({
    collection: barMachineCollection,
    source: createArraySource({
      rows: barMachines,
      collection: barMachineCollection,
      searchFields: ["hostname"],
    }),
    facets: ["status", "tags"],
    ...navigation,
  });
  const createPooled = () =>
    createDataViewsProvider({
    collection: pooledMachineCollection,
    source: createArraySource({
      rows: pooledMachines,
      collection: pooledMachineCollection,
      searchFields: ["hostname"],
    }),
    facets: ["status", "tags", "pool"],
    ...navigation,
  });
  // svelte-ignore state_referenced_locally
  const machines = withPools ? null : createMachines();
  // svelte-ignore state_referenced_locally
  const pooled = withPools ? createPooled() : null;
  // svelte-ignore state_referenced_locally
  if (selected !== undefined) {
    (machines ?? pooled)?.store.selection.add(selected);
  }
</script>

<!-- A control elsewhere that, like a toolbar's, takes no focus on a press, so the edit in the bar keeps it. -->
{#snippet outside(provider: NonNullable<typeof machines | typeof pooled>)}{#if withOutsideChange}<button type="button" onpointerdown={(event) => event.preventDefault()} onmousedown={(event) => event.preventDefault()} onclick={() => provider.store.query.setPredicate({ field: "tags", operator: "isAny", operands: ["ex-ssd"] })}>Show only machines tagged ex-ssd</button>{/if}{/snippet}

{#snippet actions()}{#if selected !== undefined}<DataViewsActionBar><button type="button">Tag</button></DataViewsActionBar>{/if}{/snippet}

{#snippet field()}<div style={inlineSize === undefined ? undefined : `inline-size: ${inlineSize}`}><DataViewsQueryBar {...bar} /></div>{/snippet}

{#if pooled !== null}<DataViews provider={pooled} {messages}>{@render actions()}{@render outside(pooled)}{@render field()}<DataViewsTable columns={pooledColumns} label="Machines" selectable={selected !== undefined} /></DataViews>{:else if machines !== null}<DataViews provider={machines} {messages}>{@render actions()}{@render outside(machines)}{@render field()}<DataViewsTable {columns} label="Machines" selectable={selected !== undefined} /></DataViews>{/if}

<!-- @component
The query bar over the sixty machines, with their table, as a story sets them
up: on a query, at a width, with the query in the frame's address, with a pool
for each machine, or with rows selected under an action bar.
-->
