import type { StoredView } from "./types.js";
/**
 * Whether a stored record is a saved view in the format this store reads.
 * Storage is an external boundary, so the record is checked before it is
 * read, never cast.
 */
export default function isStoredView(record: unknown): record is StoredView;
