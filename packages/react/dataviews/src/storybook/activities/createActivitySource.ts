import { createArraySource, type Source } from "@canonical/dataviews-core";
import { activityCollection, activityRows } from "./fixtures.js";
import type { Activity } from "./types.js";

/** A source over the review log, answering at once, ordering by date and faceting reviewer and activity. */
export default function createActivitySource(
  rows: readonly Activity[] = activityRows,
): Source<Activity> {
  return createArraySource({
    rows,
    collection: activityCollection,
    defaultSort: [{ field: "at", direction: "desc" }],
  });
}
