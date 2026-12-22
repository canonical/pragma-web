import type { ColumnToSize, ResolvedColumn } from "./types.js";
/**
 * Resolve one column-width vector: fixed columns reserve their declared px;
 * flexible columns reserve their minima, then share the remaining width by
 * weight until capped at maxPx, with unused shares redistributed among the
 * remaining flexible columns. When minima plus fixed widths exceed the
 * available width, declared widths are preserved (the container scrolls).
 * When every column is capped or fixed, leftover space stays unassigned.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function resolveColumns(columns: readonly ColumnToSize[], availableWidth: number): readonly ResolvedColumn[];
