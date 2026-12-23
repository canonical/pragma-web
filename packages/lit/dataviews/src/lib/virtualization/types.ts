/** The brand of a descriptor; never exported. */
declare const virtualized: unique symbol;

/**
 * What a table takes as `virtualization`. Made by `virtualizeRows`; nothing in
 * it is read by an application.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
export type DataTableVirtualization = { readonly [virtualized]: true };

/**
 * How `virtualizeRows` virtualizes a table's rows.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
export type VirtualRowsConfig = {
  /**
   * The height a row is placed at until it is measured, in pixels. An
   * estimate, never a clip: a taller row grows, and the table measures it.
   */
  readonly estimatedRowHeight: number;
};
