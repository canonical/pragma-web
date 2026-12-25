<script lang="ts" module>
  import {
    type Machine,
    machineCollection,
  } from "@canonical/dataviews-core/testing";
  import { createColumns } from "../../../lib/columns/index.js";

  const columns = createColumns({
    collection: machineCollection,
    columns: [
      { field: "name", header: "Host" },
      { field: "status", header: "Status" },
    ],
  });

  /** A machine, as the guide's lists name it. */
  const nameMachine = (machine: Machine): string => machine.name;
</script>

<script lang="ts">
  import type { Source } from "@canonical/dataviews-core";
  import { DataViews } from "../../../lib/pattern/DataViews/index.js";
  import { DataViewsPagination } from "../../../lib/pattern/DataViewsPagination/index.js";
  import { DataViewsSearch } from "../../../lib/pattern/DataViewsSearch/index.js";
  import { DataViewsTable } from "../../../lib/pattern/DataViewsTable/index.js";
  import createStoryProvider from "../../../storybook/createStoryProvider.js";
  import type { StoryNames } from "../../../storybook/types.js";
  import ConnectedRecordList from "./ConnectedRecordList.svelte";
  import PlainList from "./PlainList.svelte";
  import RecordList from "./RecordList.svelte";
  import StatusList from "./StatusList.svelte";

  const {
    list,
    source,
    query = "page=1&size=5",
    messages,
    labels,
  }: StoryNames & {
    /** Which of the guide's lists shows the machines. */
    list: "plain" | "status" | "standalone" | "connected";
    /** Builds the story's own source: the default answers at once. */
    source?: (() => Source<Machine>) | undefined;
    /** The query the provider starts from, as the URL spells it. */
    query?: string | undefined;
  } = $props();

  // Built once, as an application builds its own.
  // svelte-ignore state_referenced_locally
  const provider = createStoryProvider({ source, query });
</script>

{#if list === "plain"}<PlainList {provider} label="Machines" nameRecord={nameMachine} />{:else if list === "status"}<StatusList {provider} label="Machines" nameRecord={nameMachine} {messages} {labels} />{:else if list === "standalone"}<RecordList {provider} label="Machines" nameRecord={nameMachine} selectable sortBy={{ field: "name", label: "Sort by host" }} {messages} {labels} />{:else}<DataViews {provider} {messages} {labels}><DataViewsSearch label="Search machines" /><ConnectedRecordList collection={machineCollection} label="Machines" nameRecord={nameMachine} selectable {messages} {labels} /><DataViewsTable {columns} label="Machine table" selectable getRowLabel={nameMachine} /><DataViewsPagination sizes={[5, 10]} /></DataViews>{/if}

<!-- @component
One of the guide's lists over the example machines, each step's own: the plain
list, the list with its status, the standalone list with its selection and its
sort, or the connected twin in a root, beside the root's table.
-->
