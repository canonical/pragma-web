import { createColumns } from "@canonical/dataviews-svelte";
import { machines } from "./machines.js";

export const columns = createColumns({
  collection: machines,
  columns: [
    { field: "name", sortable: true, rowHeader: true },
    { field: "status", hideable: false },
    { field: "label" },
    { field: "spec.cores" },
    { field: "status", id: "status-again", header: "Again" },
    { id: "act", header: "Actions" },
  ],
});
