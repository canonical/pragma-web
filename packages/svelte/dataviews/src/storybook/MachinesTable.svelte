<script lang="ts" generics="TValues extends object">
  import {
    type Machine,
    readHostName,
  } from "@canonical/dataviews-core/testing";
  import type { Snippet } from "svelte";
  import type { DeclaredColumns } from "../lib/columns/index.js";
  import { DataViews } from "../lib/pattern/DataViews/index.js";
  import { DataViewsPagination } from "../lib/pattern/DataViewsPagination/index.js";
  import { DataViewsTable } from "../lib/pattern/DataViewsTable/index.js";
  import type { DataTableVirtualization } from "../lib/virtualization/index.js";
  import createStoryProvider from "./createStoryProvider.js";
  import type { MachineProviderConfig, StoryNames } from "./types.js";

  const {
    columns,
    options,
    pagination = false,
    sizes = [5, 10, 25],
    rooted = false,
    named = true,
    messages,
    labels,
    label,
    id,
    paginationLabel,
    selectable,
    tableProps,
    style,
    virtualization,
    children,
  }: StoryNames & {
    columns: DeclaredColumns<Machine, TValues>;
    /** The table's accessible name. */
    label: string;
    /** The table's own id. */
    id?: string | undefined;
    /** The pagination landmark's name; its own by default. */
    paginationLabel?: string | undefined;
    selectable?: boolean | undefined;
    /** The table element's own style. */
    tableProps?: { style?: string } | undefined;
    /** The style of the table's outer element. */
    style?: string | undefined;
    /** Mounts only the rows near the viewport, from `virtualizeRows`. */
    virtualization?: DataTableVirtualization | undefined;
    /** What the columns draw: the list's own `Content` parts. */
    children?: Snippet | undefined;
    /** How the story sets its provider up. */
    options?: MachineProviderConfig | undefined;
    /** Draws the pagination bar beside the table, over the same provider. */
    pagination?: boolean | undefined;
    /** The page sizes the bar offers. */
    sizes?: readonly number[] | undefined;
    /** Draws the table inside a root over the same provider. */
    rooted?: boolean | undefined;
    /** Names each row by its host; a story of row headers leaves it out. */
    named?: boolean | undefined;
  } = $props();

  // Built once, as an application builds its own.
  // svelte-ignore state_referenced_locally
  const provider = createStoryProvider(options);
  const getRowLabel = $derived(named ? readHostName : undefined);
</script>

{#snippet table()}<DataViewsTable {provider} {columns} {label} {id} {selectable} {tableProps} {style} {virtualization} {getRowLabel} {messages} {labels}>{@render children?.()}</DataViewsTable>{/snippet}

{#if rooted}<DataViews {provider}>{@render table()}</DataViews>{:else}{@render table()}{/if}{#if pagination}<DataViewsPagination {provider} label={paginationLabel} {sizes} {messages} {labels} />{/if}

<!-- @component
The table over a provider bound to the story's own source, with the pagination
bar beside it where the story asks.
-->
