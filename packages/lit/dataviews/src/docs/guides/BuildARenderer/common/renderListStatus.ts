import type {
  DataViewsMessages,
  DisplayStatus,
  RecordNoun,
} from "@canonical/dataviews-core";
import { DISPLAY_STATUS_PHASES } from "@canonical/dataviews-core/bindings";
import { html, nothing, type TemplateResult } from "lit";

/**
 * The message for each status. A switch over every status, so a status the
 * core adds fails to compile here until it has a message.
 */
const describe = (
  status: DisplayStatus,
  messages: DataViewsMessages,
  noun: RecordNoun | undefined,
): string => {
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
};

/**
 * What a list says in place of its rows, or above them. A settled outcome
 * (`terminal`) is a polite status message; a passing state (`transient`),
 * such as loading, is shown and not announced.
 *
 * @param status - The status the core resolved from the query and the result.
 * @param messages - The words the status is said in.
 * @param noun - What the records are called; undefined for the messages' own
 * word.
 * @returns The status line.
 *
 * @experimental Pre-release: a tutorial example, not exported from the
 * package.
 */
export default function renderListStatus(
  status: DisplayStatus,
  messages: DataViewsMessages,
  noun: RecordNoun | undefined,
): TemplateResult {
  const isSettled = DISPLAY_STATUS_PHASES[status.status] === "terminal";
  return html`<p data-status=${status.status} role=${isSettled ? "status" : nothing}
    >${describe(status, messages, noun)}</p
  >`;
}
