/**
 * The key a virtualization descriptor carries its implementation under. The
 * table reads it and the virtualization entry writes it. Neither the key nor
 * what it holds is exported from the package, so no descriptor is made
 * anywhere else, and the table's own entry imports this key without ever
 * importing the implementation.
 */
export const VIRTUALIZED: unique symbol = Symbol("virtualized");
