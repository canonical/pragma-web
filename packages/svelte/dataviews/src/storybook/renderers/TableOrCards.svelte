<script lang="ts" module>
  import {
    machineCollection,
    readHostName,
  } from "@canonical/dataviews-core/testing";
  import { createColumns } from "../../lib/columns/index.js";
  import { RendererSwitch } from "../../lib/common/RendererSwitch/index.js";
  import { DataViewsCards } from "../../lib/pattern/DataViewsCards/index.js";
  import { DataViewsPagination } from "../../lib/pattern/DataViewsPagination/index.js";
  import { DataViewsTable } from "../../lib/pattern/DataViewsTable/index.js";
  import MachineRoot from "../MachineRoot.svelte";
  import type { MachineProviderConfig, StoryNames } from "../types.js";

  const columns = createColumns({
    collection: machineCollection,
    columns: [
      { field: "name", header: "Host" },
      { field: "status", header: "Status" },
      { field: "region", header: "Region" },
      { field: "cores", header: "Cores" },
      { field: "owner", header: "Owner" },
    ],
  });
</script>

<script lang="ts">
  const {
    label,
    title,
    selectable = true,
    options,
    messages,
    labels,
  }: StoryNames & {
    /** The name of the table and of the cards. */
    label: string;
    /** The id of the column that heads each card. */
    title: string;
    /** Whether a machine can be selected, in either. */
    selectable?: boolean | undefined;
    /** How the story sets its provider up. */
    options?: MachineProviderConfig | undefined;
  } = $props();
</script>

{#snippet table()}<DataViewsTable {columns} {label} {selectable} getRowLabel={readHostName} />{/snippet}

{#snippet cards()}<DataViewsCards {columns} {title} {label} {selectable} getRowLabel={readHostName} />{/snippet}

<MachineRoot {options} {messages} {labels}><RendererSwitch {messages} label="Show machines as" renderers={[{ id: "table", label: "Table", content: table }, { id: "cards", label: "Cards", content: cards }]} /><DataViewsPagination sizes={[5, 10]} /></MachineRoot>

<!-- @component
A table and cards over one root, through the renderer switch, which takes
the story's words itself, with the pagination beside them.
-->
