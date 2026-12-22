/** The `./virtualization` entry: a table that mounts the rows near its view. */

/** The brand of a descriptor; never exported. */
declare const virtualized: unique symbol;

/** Made by `virtualizeRows`; nothing in it is read by an application. */
export type DataTableVirtualization = { readonly [virtualized]: true };

export type VirtualRowsConfig = {
  /** The height a row is placed at until it is measured, in pixels. */
  readonly estimatedRowHeight: number;
};

export type VirtualizeRows = (
  config: VirtualRowsConfig,
) => DataTableVirtualization;

export declare const virtualizeRows: VirtualizeRows;
