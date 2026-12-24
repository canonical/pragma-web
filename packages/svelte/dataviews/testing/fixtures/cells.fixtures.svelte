<script lang="ts" module>
  import {
    type Machine,
    machineCollection,
    storyMachines,
  } from "@canonical/dataviews-core/testing";
  import type {
    DataTableHeaderProps,
    DisplayFieldCellProps,
  } from "../../src/lib/columns/index.js";
  import { createColumns } from "../../src/lib/columns/index.js";

  /** The records every fixture page shows. */
  export const rows = storyMachines;

  /** The columns of the fixture pages: a row header, a status and an owner. */
  export const columns = createColumns({
    collection: machineCollection,
    columns: [
      { field: "name", header: "Host", rowHeader: true, sortable: true },
      { field: "status", header: "Status" },
      { field: "owner", header: "Owner" },
    ],
  });

  /** A second list over the same collection, whose content the first refuses. */
  export const otherColumns = createColumns({
    collection: machineCollection,
    columns: [{ field: "name" }, { field: "status" }],
  });

  /** What `shoutedStatus` draws of a status. */
  export const shout = (status: Machine["status"]): string =>
    status.toUpperCase();

  export { markedHeading, markedStatus, shoutedStatus };
</script>

{#snippet shoutedStatus({ value, selected }: DisplayFieldCellProps<Machine["status"], Machine>)}<b data-selected={selected}>{shout(value)}</b>{/snippet}

{#snippet markedStatus({ value }: DisplayFieldCellProps<Machine["status"], Machine>)}<i>{value}</i>{/snippet}

{#snippet markedHeading({ text }: DataTableHeaderProps)}<i>{text}</i>{/snippet}

<!-- @component
The cells the fixture pages draw, and the data behind them.
-->
