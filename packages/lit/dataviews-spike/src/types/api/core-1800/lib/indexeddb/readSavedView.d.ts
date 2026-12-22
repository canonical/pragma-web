import type { SavedView } from "../views/index.js";
import type { StoredView } from "./types.js";
/**
 * A stored saved view as this viewer sees it, with whether it is pinned;
 * its tables' keys alone, so an old key is dropped.
 */
export default function readSavedView(record: StoredView, pinned: boolean): SavedView;
