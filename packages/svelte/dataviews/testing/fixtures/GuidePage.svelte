<script lang="ts" module>
  import { type Machine, machines } from "@canonical/dataviews-core/testing";
  import { createColumns } from "../../src/lib/columns/index.js";

  const columns = createColumns({
    collection: machines,
    columns: [{ field: "name" }],
  });
  const nameMachine = (machine: Machine): string => machine.name;
</script>

<script lang="ts">
  import type {
    DataViewsLabels,
    DataViewsMessages,
  } from "@canonical/dataviews-core";
  import type {
    MachineFields,
    MachineProvider,
  } from "@canonical/dataviews-core/testing";
  import ConnectedRecordList from "../../src/docs/guides/BuildARenderer/ConnectedRecordList.svelte";
  import PlainList from "../../src/docs/guides/BuildARenderer/PlainList.svelte";
  import RecordList from "../../src/docs/guides/BuildARenderer/RecordList.svelte";
  import StatusList from "../../src/docs/guides/BuildARenderer/StatusList.svelte";
  import { DataViews } from "../../src/lib/pattern/DataViews/index.js";
  import { DataViewsTable } from "../../src/lib/pattern/DataViewsTable/index.js";

  const {
    provider,
    show = ["plain", "status", "standalone", "connected"],
    messages,
    labels,
  }: {
    provider: MachineProvider;
    /** Which lists the page draws; "stray" is the twin outside a root. */
    show?:
      | readonly ("plain" | "status" | "standalone" | "connected" | "stray")[]
      | undefined;
    messages?: Partial<DataViewsMessages> | undefined;
    labels?: DataViewsLabels<MachineFields> | undefined;
  } = $props();
</script>

{#if show.includes("plain")}<PlainList {provider} label="Plain" nameRecord={nameMachine} />{/if}
{#if show.includes("status")}<StatusList {provider} label="With status" nameRecord={nameMachine} {messages} {labels} />{/if}
{#if show.includes("standalone")}<RecordList {provider} label="Standalone" nameRecord={nameMachine} selectable sortBy={{ field: "name", label: "Sort by host" }} {messages} {labels} />{/if}
{#if show.includes("connected")}<DataViews {provider}><ConnectedRecordList collection={machines} label="Connected" nameRecord={nameMachine} selectable /><DataViewsTable {columns} label="Table" selectable getRowLabel={nameMachine} /></DataViews>{/if}
{#if show.includes("stray")}<ConnectedRecordList collection={machines} label="Stray" nameRecord={nameMachine} />{/if}

<!-- @component
A page of the lists the guide to a renderer builds, over one provider: the
plain list, the list with its status, the standalone list with its selection
and its sort, and the connected twin in a root beside the root's table.
-->
