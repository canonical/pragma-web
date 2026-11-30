import type {
  DataViewsMessages,
  DisplayStatus,
  RecordNoun,
} from "@canonical/dataviews-core";

/**
 * The text shown for each status when no renderer is supplied, in the table's
 * words. A switch over every status, so one the core adds is a compile error
 * here until it has a message. A status naming the records names them by
 * `noun`, or in the message's own word.
 */
export default function describeStatus(
  status: DisplayStatus,
  messages: DataViewsMessages,
  { noun }: { readonly noun?: RecordNoun | undefined } = {},
): string {
  switch (status.status) {
    case "pending":
      return messages.statusPending;
    case "failed":
      return messages.statusFailed({ reason: status.reason, noun });
    case "refused":
      return messages.statusRefused(status.reason);
    case "refresh-failed":
      return messages.statusRefreshFailed({ reason: status.reason, noun });
    case "stale":
      return messages.statusStale({ reason: status.reason, noun });
    case "no-access":
      return messages.statusNoAccess({ noun });
    case "no-results":
      return messages.statusNoResults({ noun });
    case "no-data":
      return messages.statusNoData;
  }
}
