import type {
  DataViewsProvider,
  NavigationAdapter,
  Source,
} from "@canonical/dataviews-core";
import type { activityCollection } from "./fixtures.js";

/** One activity of the review log. */
export type Activity = {
  readonly id: string;
  readonly at: string;
  readonly actor: string;
  readonly actorName: string;
  readonly kind: "approval" | "comment" | "push" | "rejection";
  readonly summary: string;
};

export type ActivityFields = typeof activityCollection.schema.fields;

export type ActivityProvider = DataViewsProvider<ActivityFields, Activity>;

/** How a story's provider is built. */
export type ActivityProviderConfig = {
  readonly source?: () => Source<Activity>;
  readonly navigation?: NavigationAdapter;
};
