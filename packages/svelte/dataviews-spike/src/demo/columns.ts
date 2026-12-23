import { createColumns } from "../lib/index.js";
import { blocks } from "./collection.js";

export const columns = createColumns({
  collection: blocks,
  columns: [
    {
      field: "name",
      header: "Name",
      sortable: true,
      sizing: { kind: "flex", weight: 2, minPx: 160 },
    },
    { field: "kind", header: "Kind", sortable: true, resizable: true },
    { field: "tier", header: "Tier", sortable: true },
    { field: "implementations", header: "Implemented in", sortable: true },
  ],
});
