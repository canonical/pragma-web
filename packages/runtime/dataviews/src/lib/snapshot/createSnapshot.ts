import type { ViewPresentation } from "../presentation/index.js";
import type { DataViewsSnapshot } from "./types.js";

/** Configuration of one snapshot. */
type SnapshotConfig = {
  /** The query as a saved view spells it: through the encoder, with no window. */
  readonly query: URLSearchParams;
  /** The arrangement to keep with the query. */
  readonly presentation: ViewPresentation;
};

/**
 * Create one snapshot: the query as the text the view spelled, beside a
 * deep copy of the arrangement, frozen at its top, so nothing in it is shared
 * with the arrangement in force.
 */
export default function createSnapshot(
  config: SnapshotConfig,
): DataViewsSnapshot {
  return Object.freeze({
    query: config.query.toString(),
    presentation: Object.freeze(structuredClone(config.presentation)),
  });
}
