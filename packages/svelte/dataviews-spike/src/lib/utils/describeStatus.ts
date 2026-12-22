import type {
  DataViewsMessages,
  DisplayStatus,
} from "@canonical/dataviews-core";

/** The text of one status, in the root's words. */
export default function describeStatus(
  status: DisplayStatus,
  messages: DataViewsMessages,
): string {
  switch (status.status) {
    case "pending":
      return messages.statusPending;
    case "failed":
      return messages.statusFailed(status.reason);
    case "refused":
      return messages.statusRefused(status.reason);
    case "refresh-failed":
      return messages.statusRefreshFailed(status.reason);
    case "stale":
      return messages.statusStale(status.reason);
    case "no-access":
      return messages.statusNoAccess;
    case "no-results":
      return messages.statusNoResults;
    case "no-data":
      return messages.statusNoData;
  }
}
