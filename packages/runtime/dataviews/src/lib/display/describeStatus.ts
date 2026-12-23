import type { ResolvedLabels } from "../labels/index.js";
import type { DataViewsMessages } from "../messages/index.js";
import type { DisplayStatus } from "./types.js";

/**
 * The text a table shows for its status, in the root's words. A switch over
 * every status, so a new one is a compile error here until it has a
 * message. Pure.
 *
 * @param status - The status.
 * @param messages - The root's words.
 * @param names - What the records are called, or the messages' own word.
 * @returns The text.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function describeStatus(
  status: DisplayStatus,
  messages: DataViewsMessages,
  { noun }: Pick<ResolvedLabels, "noun">,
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
