<script lang="ts">
  import type { NavigationAdapter, Source } from "@canonical/dataviews-core";
  import type { Machine } from "@canonical/dataviews-core/testing";
  import { DataViews } from "../../lib/pattern/DataViews/index.js";
  import { DataViewsFilters } from "../../lib/pattern/DataViewsFilters/index.js";
  import { DataViewsPagination } from "../../lib/pattern/DataViewsPagination/index.js";
  import { DataViewsSearch } from "../../lib/pattern/DataViewsSearch/index.js";
  import { DataViewsTable } from "../../lib/pattern/DataViewsTable/index.js";
  import createStoryProvider from "../createStoryProvider.js";
  import type { StoryNames } from "../types.js";
  import {
    SERVER_BACKED_COLUMNS,
    SERVER_BACKED_FACETS,
    SERVER_BACKED_PARTS,
    SERVER_BACKED_QUERY,
  } from "./constants.js";

  const {
    source,
    navigation,
    messages,
    labels,
  }: StoryNames & {
    /** Builds the source reaching the endpoint, once for the screen. */
    source: () => Source<Machine>;
    /** Builds where the applied query lives; in the provider alone by default. */
    navigation?: (() => NavigationAdapter) | undefined;
  } = $props();

  // Built once, as an application builds its own.
  // svelte-ignore state_referenced_locally
  const provider = createStoryProvider({
    source,
    query: SERVER_BACKED_QUERY,
    navigation,
    facets: SERVER_BACKED_FACETS,
  });
</script>

<DataViews {provider} {messages} {labels}><DataViewsSearch label={SERVER_BACKED_PARTS.searchLabel} /><DataViewsFilters /><DataViewsTable columns={SERVER_BACKED_COLUMNS} label={SERVER_BACKED_PARTS.tableLabel} /><DataViewsPagination sizes={SERVER_BACKED_PARTS.sizes} /></DataViews>

<!-- @component
The screen the server-backed stories draw: search, filters, the sortable table
and its pagination over one provider whose source reaches a mock endpoint,
asking it for the status and cores facets. The page holds five machines, so
paging reaches the endpoint too.
-->
