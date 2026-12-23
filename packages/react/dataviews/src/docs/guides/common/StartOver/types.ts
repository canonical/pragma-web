import type { DataViewsStore, RowRecord } from "@canonical/dataviews-core";

/**
 * Props of the start over control.
 *
 * @experimental Pre-release: a cookbook example, not exported from the
 * package.
 */
export type StartOverProps<TRow extends object = RowRecord> = {
  /** The provider's store, whose reset the control runs. */
  readonly store: DataViewsStore<TRow>;
};
