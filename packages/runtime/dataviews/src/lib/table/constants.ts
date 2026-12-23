import type { ColumnSizing } from "../geometry/index.js";

/** The sizing of a column that declares none. */
export const DEFAULT_SIZING: ColumnSizing = Object.freeze({
  kind: "flex",
  weight: 1,
  minPx: 96,
});

/** What a table without an id keeps its arrangement under, for itself alone. */
export const UNNAMED_TABLE = "table";
