import type { ArrangedColumn, DeclaredColumn, ViewPresentation } from "./types.js";
/**
 * Place a renderer's declared columns as the arrangement in force has them,
 * reading only the keys the table kept under its id.
 *
 * The order is the stored list of column ids: an id naming no declared
 * column is ignored, and a declared column the list does not name takes
 * its declared position — after the nearest declared column before it that
 * the list does name, or first. The hidden columns are the stored list of
 * ids, less the ones the renderer does not declare or declares as not
 * hideable; when every column would be hidden, the first stays visible.
 * Each column is returned as declared, with the width the arrangement holds
 * for it, unbounded: holding it to the declared bounds is the renderer's.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function resolveColumnArrangement<TColumn extends DeclaredColumn>(table: string, columns: readonly TColumn[], presentation: ViewPresentation): readonly ArrangedColumn<TColumn>[];
