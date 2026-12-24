/**
 * The key a descriptor from `virtualizeRows` keeps its body under: read by
 * the table, and by nothing an application writes.
 */
export const VIRTUALIZED: unique symbol = Symbol("virtualized");
