/** `@canonical/dataviews-lit/virtualization`: bytes only its importer ships. */
import type { DataTableVirtualization } from "./types.js";

/** Mounts only the rows near the viewport. For a table's `virtualization`. */
export declare function virtualizeRows(options: {
  /** In pixels, until the row is measured. */
  readonly estimatedRowHeight: number;
}): DataTableVirtualization;

export type { DataTableVirtualization } from "./types.js";
