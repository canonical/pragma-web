/**
 * Rewritten from packages/react/dataviews/src/lib/utils: none of it names a
 * framework, and the core exports none of it. See question 8 of the findings.
 */
import type {
  DataViewsMessages,
  DisplayStatus,
} from "@canonical/dataviews-core";

/** React's isPlainClick.ts. */
export const isPlainClick = (event: MouseEvent): boolean =>
  event.button === 0 &&
  !event.metaKey &&
  !event.ctrlKey &&
  !event.shiftKey &&
  !event.altKey;

/** React's listHiddenFields.ts, less the keys React needs. */
export const listHiddenFields = (
  params: URLSearchParams | null,
  omit: readonly string[],
): readonly (readonly [string, string])[] =>
  params === null ? [] : [...params].filter(([name]) => !omit.includes(name));

/** React's spellPrimitiveValue.ts. */
export const spellPrimitiveValue = (value: unknown): string | null => {
  switch (typeof value) {
    case "string":
      return value;
    case "number":
    case "bigint":
    case "boolean":
      return String(value);
    default:
      return null;
  }
};

/** React's describeStatus.ts. */
export const describeStatus = (
  status: DisplayStatus,
  messages: DataViewsMessages,
): string => {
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
};
