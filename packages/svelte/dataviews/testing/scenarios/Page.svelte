<script lang="ts">
  import type {
    RowRecord,
    SchemaFieldDefinition,
  } from "@canonical/dataviews-core";
  import { createColumns } from "../../src/lib/columns/index.js";
  import { DataViews } from "../../src/lib/pattern/DataViews/index.js";
  import { DataViewsFilters } from "../../src/lib/pattern/DataViewsFilters/index.js";
  import { DataViewsPagination } from "../../src/lib/pattern/DataViewsPagination/index.js";
  import { DataViewsQueryBar } from "../../src/lib/pattern/DataViewsQueryBar/index.js";
  import { DataViewsSearch } from "../../src/lib/pattern/DataViewsSearch/index.js";
  import { DataViewsSortPanel } from "../../src/lib/pattern/DataViewsSortPanel/index.js";
  import { DataViewsTable } from "../../src/lib/pattern/DataViewsTable/index.js";
  import { DataTableSettingsMenu } from "../../src/lib/subcomponent/DataTableSettingsMenu/index.js";
  import type { ScenarioSetup } from "./types.js";

  const { provider, parts, messages }: ScenarioSetup = $props();

  /** What a table's data holds beside its own props. */
  type TableData = {
    readonly columns: Parameters<
      typeof createColumns<readonly SchemaFieldDefinition[], RowRecord, never>
    >[0]["columns"];
    readonly provider?: ScenarioSetup["provider"];
    readonly settings?: boolean;
  };

  /** The parts drawn so far, by the name a scenario gives each. */
  const DRAWN = [
    "Filters",
    "Pagination",
    "QueryBar",
    "Search",
    "SortPanel",
    "Table",
  ];

  // A scenario's parts are data: the one place where data becomes the props
  // of whichever part it names. A table takes no list but one from
  // `createColumns`, so its plain columns are declared here, once for each
  // table, over the collection of its own provider or the root's.
  // svelte-ignore state_referenced_locally
  const drawn = parts.map(({ part, ...props }) => {
    if (typeof part !== "string" || !DRAWN.includes(part)) {
      throw new Error(`no part ${part} in Svelte`);
    }
    if (part !== "Table") return { part, props };
    const { columns, settings, ...rest } = props as TableData;
    return {
      part,
      props: {
        ...rest,
        ...(settings === true ? { settings: menu } : {}),
        columns: createColumns({
          // svelte-ignore state_referenced_locally
          collection: (rest.provider ?? provider).collection,
          columns,
        }),
      },
    };
  });
  // Whichever part it names takes the data as its own props.
  // biome-ignore lint/suspicious/noExplicitAny: a scenario's part is data
  const read = (props: object): any => props;
</script>

{#snippet menu()}<DataTableSettingsMenu />{/snippet}

<DataViews {provider} {messages}>{#each drawn as { part, props }, at (at)}{#if part === "Table"}<DataViewsTable {...read(props)} />{:else if part === "Filters"}<DataViewsFilters {...read(props)} />{:else if part === "QueryBar"}<DataViewsQueryBar {...read(props)} />{:else if part === "Search"}<DataViewsSearch {...read(props)} />{:else if part === "SortPanel"}<DataViewsSortPanel {...read(props)} />{:else}<DataViewsPagination {...read(props)} />{/if}{/each}</DataViews>

<!-- @component
The page a shared scenario asks for: a root around the parts it names, in
their order.
-->
