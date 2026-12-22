import type { SavedView, SavedViewsHost, StoredQuery } from "./types.js";
/**
 * A stored query as this collection reads it. A parameter naming no field
 * of the collection is refused rather than left out, since leaving it out
 * would widen the query.
 */
export default function readStoredQuery(view: SavedView, host: Pick<SavedViewsHost, "schema" | "capabilities">): StoredQuery;
