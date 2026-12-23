import { createColumns } from "../../../src/lib/index.js";
import { machines } from "../../../src/types/api/examples/machines.js";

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
