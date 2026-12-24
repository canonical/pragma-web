import type {
  DisplayEntry,
  RowModel,
} from "@canonical/dataviews-core/bindings";
import type { Component, Snippet } from "svelte";
import type { Attachment } from "svelte/attachments";
import type { VIRTUALIZED } from "./constants.js";

/** Where a virtualized body places one row, which the row draws itself. */
export type EntryPlacement = {
  /** Follows the row while it is on the page. */
  readonly attach: Attachment<HTMLTableRowElement>;
  /** Its place among every row, the header's counted: its `aria-rowindex`. */
  readonly position: number;
  /** The space above it, in pixels, where rows before it are not mounted. */
  readonly gap: number;
};

/** What a table hands the body that mounts only the rows near its viewport. */
export type VirtualBodyProps = {
  /** Everything the body shows, in order. */
  readonly entries: readonly DisplayEntry[];
  /** Draws one entry as the table does, where the body places it. */
  readonly row: Snippet<[DisplayEntry, EntryPlacement?]>;
  /** The records drawn: a replaced one is measured again. */
  readonly model: RowModel<object>;
  /** The column tracks drawn: other tracks outdate every height. */
  readonly tracks: string | undefined;
  readonly estimatedRowHeight: number;
  /**
   * Whether scripts have taken over: until then, a body that may stand over a
   * server's page draws every row, as the server does.
   */
  readonly scripted: boolean;
};

/** What a descriptor holds under its key. */
export type Virtualized = {
  readonly body: Component<VirtualBodyProps>;
  readonly estimatedRowHeight: number;
};

/** A descriptor as the table reads it. */
export type VirtualizedDescriptor = { readonly [VIRTUALIZED]: Virtualized };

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
