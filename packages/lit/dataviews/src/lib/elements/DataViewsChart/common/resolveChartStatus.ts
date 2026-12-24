import type { DisplayStatus } from "@canonical/dataviews-core";

/**
 * Work out a chart's status from its own facet, not from its rows.
 *
 * @param status - The status the core gives the rows.
 * @param answered - Whether a facet answers the applied filter and search.
 * @param pending - Whether a request is in flight.
 * @returns The chart's status; null where the facet speaks for itself.
 *
 * @experimental Private to the prototype chart, and may change with it.
 */
export default function resolveChartStatus(
  status: DisplayStatus | null,
  answered: boolean,
  pending: boolean,
): DisplayStatus | null {
  if (answered) {
    switch (status?.status) {
      case "failed":
      case "refused":
      case "stale":
      case "refresh-failed":
        return { status: "refresh-failed", reason: status.reason };
      default:
        return null;
    }
  }
  if (pending || status?.status === "pending") {
    return { status: "pending" };
  }
  switch (status?.status) {
    case "failed":
    case "refused":
    case "stale":
      return { status: "failed", reason: status.reason };
    case "no-access":
      return status;
    default:
      return null;
  }
}
