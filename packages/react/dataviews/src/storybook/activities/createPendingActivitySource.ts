import type { Source } from "@canonical/dataviews-core";
import createActivitySource from "./createActivitySource.js";
import type { Activity } from "./types.js";

/** A source that never answers. */
export default function createPendingActivitySource(): Source<Activity> {
  return {
    ...createActivitySource(),
    execute: () => () => undefined,
  };
}
