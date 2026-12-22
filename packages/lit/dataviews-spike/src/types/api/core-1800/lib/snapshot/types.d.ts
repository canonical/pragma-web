import type { ViewPresentation } from "../presentation/index.js";
/**
 * What a saved view keeps of the collection, as one serialisable value: its
 * query as canonical text, written through the encoder with no window, and
 * the arrangement it was created with. Plain JSON, so a view store can keep
 * it.
 *
 * Never the selection: a restored selection could name records the viewer
 * can no longer see, and an action's targets are captured when it runs,
 * never taken from a selection put back later.
 */
export type DataViewsSnapshot = {
    /** The query as canonical text: `status=running&sort=cores__desc`. */
    readonly query: string;
    /** The arrangement kept with the query: widths, order and visibility, keyed. */
    readonly presentation: ViewPresentation;
};
