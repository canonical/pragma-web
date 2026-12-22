import { machines } from "../types/api/examples/machines.js";
import createColumns from "./createColumns.js";

/** The columns of `examples/columns.ts`, made by the running helper. */
export const columns = createColumns({
  collection: machines,
  columns: [
    { field: "name", sortable: true, rowHeader: true },
    { field: "status", header: "Status", hideable: false },
    { field: "label", header: "Label" },
    { field: "spec.cores", header: "Cores" },
    { field: "status", id: "status-again", header: "Again" },
    { id: "act", header: "Actions" },
  ],
});
