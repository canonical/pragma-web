import type { Source } from "@canonical/dataviews-core";
import createActivitySource from "./createActivitySource.js";
import type { Activity } from "./types.js";

/** A source failing every request: the review log cannot be reached. */
export default function createFailingActivitySource(): Source<Activity> {
  return {
    ...createActivitySource(),
    execute: (_request, deliver) => {
      deliver({
        status: "failed",
        failure: {
          reason: "the review log could not be reached",
          cause: null,
          transient: null,
        },
      });
      return () => undefined;
    },
  };
}
