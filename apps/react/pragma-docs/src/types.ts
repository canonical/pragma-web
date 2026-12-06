import type { ReplayRecords } from "#relay";

/** What the server sends the browser entry, beside the router's state. */
export interface SitePageData {
  /** The clean answers the server captured, for the browser to replay. */
  readonly records: ReplayRecords;
}
