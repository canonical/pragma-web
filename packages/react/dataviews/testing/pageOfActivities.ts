import {
  createPage,
  type Facet,
  type SourcePage,
} from "@canonical/dataviews-core";
import { countExactly } from "@canonical/dataviews-core/testing";
import type { Activity } from "./activities.types.js";

const facetOf = (rows: readonly Activity[], field: "actor" | "kind"): Facet => {
  const counts = new Map<string, number>();
  for (const row of rows) {
    counts.set(row[field], (counts.get(row[field]) ?? 0) + 1);
  }
  return {
    kind: "values",
    values: [...counts].map(([value, count]) => ({
      value,
      count: countExactly(count),
    })),
  };
};

/** A page of activities, counted exactly, with the actor and kind facets they hold. */
export default function pageOfActivities(
  rows: readonly Activity[],
): SourcePage<Activity> {
  return createPage({
    rows,
    matched: rows.length,
    facets: { actor: facetOf(rows, "actor"), kind: facetOf(rows, "kind") },
  });
}
