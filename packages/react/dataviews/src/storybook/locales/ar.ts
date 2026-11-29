import type { DataViewsMessages } from "@canonical/dataviews-core";
import { resolveMessages } from "@canonical/dataviews-core/bindings";

/**
 * Every DataViews message, in Arabic: declared for its tests, it is the
 * English record until the Arabic one is written. Story-only.
 */
const ar: DataViewsMessages = resolveMessages();

/** The record, frozen: a story cannot change it for the next. */
export default Object.freeze(ar);
