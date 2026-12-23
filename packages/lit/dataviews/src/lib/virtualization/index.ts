/**
 * A table that mounts only the rows near its viewport: an entry of its own, so
 * a table that never imports it never ships it.
 *
 * @packageDocumentation
 */

export type { DataTableVirtualization, VirtualRowsConfig } from "./types.js";
export { default as virtualizeRows } from "./virtualizeRows.js";
