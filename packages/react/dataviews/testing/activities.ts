/**
 * The activity collection the DataTimeline tests share: an event record with a
 * date, an actor and a kind, its collection, the declaration a complete
 * local source makes over it, the mapping a timeline reads it through, and a
 * provider over a manual source the test answers by hand or at once.
 */

import {
  type CapabilityDeclaration,
  createCollection,
  createPage,
  declareCapabilities,
  type Facet,
  type QueryLocation,
  type SourceCapabilities,
  type SourcePage,
} from "@canonical/dataviews-core";
import { countExactly } from "@canonical/dataviews-core/testing";
import type { TimelineFieldMapping } from "../src/lib/_work_in_progress/DataTimeline/index.js";
import type { Activity, ActivityFields } from "./activities.types.js";
import activity from "./activity.js";
import { COUNTED_EXACTLY } from "./fixtures.js";

/** The activity collection every DataTimeline test mounts over. */
export const activities = createCollection({
  identify: (activity: Activity) => activity.id,
  fields: [
    { field: "at", kind: "date" },
    { field: "actor", kind: "choices" },
    { field: "actorName", kind: "text" },
    {
      field: "kind",
      kind: "choices",
      options: ["approval", "comment", "push"],
    },
    { field: "summary", kind: "text" },
  ],
});

/** The mapping a timeline reads an activity through. */
export const ACTIVITY_MAPPING: TimelineFieldMapping = {
  dateTime: "at",
  actorId: "actor",
  actorName: "actorName",
  eventType: "kind",
  description: "summary",
};

/** A page of five activities, oldest first: two runs of Jane's, then John's. */
export const ACTIVITY_PAGE: readonly Activity[] = [
  activity("a-1", 1, "jane", "comment"),
  activity("a-2", 2, "jane", "comment"),
  activity("a-3", 3, "jane", "approval"),
  activity("a-4", 4, "john", "push"),
  activity("a-5", 5, "john", "push"),
];

/** What the fixture source declares: it filters by actor and kind, orders by date and facets both. */
export const ACTIVITY_CAPABILITIES: SourceCapabilities = declareCapabilities(
  activities,
  {
    filter: { actor: ["isAny"], kind: ["isAny"] },
    sort: { fields: ["at"], terms: 1, tiebreak: "opaque" },
    counts: COUNTED_EXACTLY,
    facets: ["actor", "kind"],
  } as const satisfies CapabilityDeclaration<ActivityFields>,
);
