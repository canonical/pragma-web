import type { ColumnLayout, ColumnLayoutConfig } from "./types.js";
/**
 * Create the layout record for one table's columns: their declared sizing,
 * with the widths the collection's presentation holds for them applied as
 * fixed overrides, each held to its declared bounds.
 *
 * The presentation is the one authority: a resize is written to it under
 * the table's id. `state` derives from it, and construction subscribes to
 * nothing.
 *
 * @note Impure: keeps the last arrangement it derived from and the snapshot
 * it derived, so a read of an unchanged arrangement answers the same object.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createColumnLayout(config: ColumnLayoutConfig): ColumnLayout;
