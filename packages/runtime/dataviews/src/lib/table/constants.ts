import type { ColumnSizing } from "../geometry/index.js";

/** The sizing of a column that declares none. */
export const DEFAULT_SIZING: ColumnSizing = Object.freeze({
  kind: "flex",
  weight: 1,
  minPx: 96,
});

/** What a table without an id keeps its arrangement under, for itself alone. */
export const UNNAMED_TABLE = "table";

/** How far one arrow key moves a column's edge, in pixels. */
export const RESIZE_STEP = 16;

/**
 * How far a press may travel, in pixels, and still be a press rather than a
 * drag: wide enough for a finger, which wobbles further than a mouse.
 */
export const PRESS_SLOP = 8;

/** What the column solver's rounding may leave, in pixels: no move at all. */
export const WIDTH_TOLERANCE = 0.5;
