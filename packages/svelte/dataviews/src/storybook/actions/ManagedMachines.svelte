<script lang="ts" module>
  import {
    machineCollection,
    readHostName,
  } from "@canonical/dataviews-core/testing";
  import { createColumns } from "../../lib/columns/index.js";

  const columns = createColumns({
    collection: machineCollection,
    columns: [
      { field: "name", header: "Host" },
      { field: "status", header: "Status" },
      { field: "owner", header: "Owner" },
    ],
  });
</script>

<script lang="ts">
  import { DataViewsActionBar } from "../../lib/pattern/DataViewsActionBar/index.js";
  import { DataViewsPagination } from "../../lib/pattern/DataViewsPagination/index.js";
  import { DataViewsTable } from "../../lib/pattern/DataViewsTable/index.js";
  import MachineRoot from "../MachineRoot.svelte";
  import createManagedSource from "./createManagedSource.js";
  import MachinesSelected from "./MachinesSelected.svelte";
  import SelectionAction from "./SelectionAction.svelte";

  const {
    select = [],
    counted = false,
    ...rest
  }: {
    /** The machines selected as the story opens. */
    select?: readonly string[] | undefined;
    /** Draws the story's own count in place of the bar's. */
    counted?: boolean | undefined;
    /** The bar's own props. */
    label?: string | undefined;
  } = $props();
</script>

{#snippet own()}<MachinesSelected />{/snippet}

<!-- svelte-ignore state_referenced_locally -->
<MachineRoot options={{ source: createManagedSource, query: "page=1&size=5", prepare: (built) => { built.store.selection.add(select); } }}><DataViewsTable {columns} label="Machines" selectable getRowLabel={readHostName} /><DataViewsPagination sizes={[5, 10]} /><DataViewsActionBar {...rest} indicator={counted ? own : undefined}><SelectionAction action="archive">Archive</SelectionAction><SelectionAction action="delete" destructive icon="delete">Delete</SelectionAction></DataViewsActionBar></MachineRoot>

<!-- @component
The table, the pagination bar and the action bar with two actions, inside a
root over a source that can archive and delete the machines, five to a page.
-->
