/**
 * The activity collection the DataTimeline stories share: a review log of a
 * merge proposal, its collection and mapping, and sources answering it at
 * once, never, with a failure, or with nothing.
 */

import {
  createCollection,
  type DataViewsLabels,
} from "@canonical/dataviews-core";
import type { TimelineFieldMapping } from "../../lib/_work_in_progress/DataTimeline/index.js";
import type { Activity, ActivityFields } from "./types.js";

/** The review log's collection. */
export const activityCollection = createCollection({
  identify: (activity: Activity) => activity.id,
  fields: [
    { field: "at", kind: "date" },
    { field: "actor", kind: "choices" },
    { field: "actorName", kind: "text" },
    {
      field: "kind",
      kind: "choices",
      options: ["approval", "comment", "push", "rejection"],
    },
    { field: "summary", kind: "text" },
  ],
});

/** How a timeline reads an activity. */
export const activityMapping: TimelineFieldMapping = {
  dateTime: "at",
  actorId: "actor",
  actorName: "actorName",
  eventType: "kind",
  description: "summary",
};

/**
 * The review log's names, for the root: the shared query bar and sort panel
 * name the reviewer, the activity and the date by them, and offer each
 * reviewer by name.
 */
export const activityLabels = {
  noun: { singular: "activity", plural: "activities" },
  fields: {
    at: "Date",
    actor: "Reviewer",
    actorName: "Reviewer's name",
    kind: "Activity",
    summary: "Summary",
  },
  options: {
    actor: { ana: "Ana Lima", ben: "Ben Okafor", chen: "Chen Wei" },
    kind: {
      approval: "Approval",
      comment: "Comment",
      push: "Push",
      rejection: "Rejection",
    },
  },
} as const satisfies DataViewsLabels<ActivityFields>;

const PEOPLE = [
  ["ana", "Ana Lima"],
  ["ben", "Ben Okafor"],
  ["chen", "Chen Wei"],
] as const;

const KINDS = ["push", "comment", "comment", "approval", "rejection"] as const;

const SAID = {
  push: "Pushed",
  comment: "Commented on",
  approval: "Approved",
  rejection: "Rejected",
} as const;

/** Twenty-four activities, one every five hours from a fixed start, in runs of one reviewer. */
export const activityRows: readonly Activity[] = Array.from(
  { length: 24 },
  (_unused, at) => {
    const [actor, actorName] = PEOPLE[Math.floor(at / 3) % PEOPLE.length] ?? [
      "ana",
      "Ana Lima",
    ];
    const kind = KINDS[at % KINDS.length] ?? "comment";
    return {
      id: `activity-${String(at + 1).padStart(2, "0")}`,
      at: new Date(Date.UTC(2026, 8, 1, 9) + at * 5 * 3_600_000).toISOString(),
      actor,
      actorName,
      kind,
      summary: `${SAID[kind]} revision ${Math.floor(at / 4) + 1}`,
    };
  },
);
