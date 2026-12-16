import { createCollection } from "@canonical/dataviews-core";
import type { EntityRow } from "./types.js";

/**
 * The things of an entity lens's list, as DataViews holds them: every lens
 * lists things by the same slots, so one collection serves them all.
 */
const entities = createCollection({
  identify: (row: EntityRow) => row.uri,
  fields: [
    { field: "label", kind: "text" },
    { field: "category", kind: "text" },
    { field: "status", kind: "text" },
  ],
});

export default entities;
