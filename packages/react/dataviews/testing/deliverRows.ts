import type { SourceDelivery } from "@canonical/dataviews-core";
import { buildPage } from "@canonical/dataviews-core/testing";

/** A delivered page of rows, counted exactly and grouped by nothing. */
export default function deliverRows<TRow extends object>(
  rows: readonly TRow[],
): SourceDelivery<TRow> {
  return {
    status: "succeeded",
    page: buildPage(rows),
  };
}
