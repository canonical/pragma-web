import type { DataTableVirtualization, VirtualRowsConfig } from "./types.js";

/**
 * Describe a table that mounts only the rows near its viewport.
 *
 * @param config - The height a row is placed at until it is measured.
 * @returns What a table takes as `virtualization`.
 * @throws When that height is not a positive number.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
declare function virtualizeRows(
  config: VirtualRowsConfig,
): DataTableVirtualization;

export default virtualizeRows;
