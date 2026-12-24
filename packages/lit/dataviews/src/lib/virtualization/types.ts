/**
 * What the table and its virtualization share: what a virtual body takes
 * from the table that draws it, what it answers, and what a descriptor
 * carries between the table and the entry that writes it. No implementation
 * is named here, so the table loads none of it.
 */

import type {
  DisplayEntry,
  RowModel,
} from "@canonical/dataviews-core/bindings";
import type { ReactiveElement } from "lit";
import type { VIRTUALIZED } from "./constants.js";

/** The table a virtual body is made for, as far as the body reads it. */
export type VirtualTable = {
  /** The element that draws the rows, and is drawn again as they change. */
  readonly host: ReactiveElement;
  /** The row group, once drawn: what holds it is the viewport that scrolls. */
  readonly readBody: () => HTMLTableSectionElement | null;
  /**
   * Whether scripts run the table: a server, and the drawing that takes
   * over its page, draw every row.
   */
  readonly isScripted: () => boolean;
};

/** What a drawing shows beside its entries, which a new one may outdate. */
export type VirtualDrawing = {
  /** The records drawn: a replaced one may have another height. */
  readonly model: RowModel<object>;
  /** The table's tracks, whose change wraps every row again. */
  readonly tracks: string | undefined;
};

/** The rows a table draws, and the space of the ones it leaves out. */
export type VirtualRowsDrawn = {
  /** In display order, each with the space left out right before it. */
  readonly rows: readonly {
    readonly entry: DisplayEntry;
    readonly gap: number;
  }[];
  /** The space before the first row and after the last, in pixels. */
  readonly before: number;
  readonly after: number;
  /** Whether a row is still to be measured: the body is busy meanwhile. */
  readonly measuring: boolean;
};

/** One table's virtual body, for as long as the table holds its descriptor. */
export type VirtualBody = {
  /**
   * The rows to draw for these entries, told as the table draws them.
   *
   * @param entries - Every entry the table displays, in order.
   * @param drawing - What the drawing shows beside them.
   */
  readonly read: (
    entries: readonly DisplayEntry[],
    drawing: VirtualDrawing,
  ) => VirtualRowsDrawn;
  /** The table lets the body go: it observes and listens to nothing more. */
  readonly release: () => void;
};

/** What a virtualization descriptor carries: how a table gets its body. */
export type Virtualized = {
  readonly createBody: (table: VirtualTable) => VirtualBody;
};

/**
 * What a table takes as `virtualization`. Made by `virtualizeRows`; nothing in
 * it is read by an application.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
export type DataTableVirtualization = {
  /** The implementation, private to the package: nothing to read here. */
  readonly [VIRTUALIZED]: Virtualized;
};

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
