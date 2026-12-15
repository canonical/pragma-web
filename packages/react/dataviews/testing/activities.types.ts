/**
 * The types the activity fixtures share, kept apart from the values so the
 * module that builds them exports values alone.
 */

import type {
  Collection,
  DataViewsProvider,
  DataViewsProviderConfig,
  InitialState,
  NavigationAdapter,
  SourceCapabilities,
} from "@canonical/dataviews-core";
import type {
  ManualSource,
  ManualSourceConfig,
} from "@canonical/dataviews-core/testing";
import type { activities } from "./activities.js";

/** One activity record, as a source would deliver it. */
export type Activity = {
  readonly id: string;
  readonly at: string;
  readonly actor: string;
  readonly actorName: string;
  readonly kind: "approval" | "comment" | "push";
  readonly summary: string;
};

/** The fields of the activity collection, for typed providers. */
export type ActivityFields = typeof activities.schema.fields;

/** The provider every Timeline test drives, over the activity collection. */
export type ActivityProvider = DataViewsProvider<ActivityFields, Activity>;

/** How one test's activity provider is set up. */
export type ActivityProviderConfig = Omit<
  ManualSourceConfig<Activity>,
  "capabilities"
> & {
  readonly capabilities?: SourceCapabilities | undefined;
  /** The rows every request is answered with at once; by hand when left out. */
  readonly rows?: readonly Activity[] | undefined;
  readonly navigation?: NavigationAdapter | undefined;
  /** Where the store starts, as a server render's query would. */
  readonly initialState?: InitialState | undefined;
  /** The facets the provider asks for. Defaults to the actor and the kind. */
  readonly facets?:
    | DataViewsProviderConfig<ActivityFields, Activity>["facets"]
    | undefined;
};

/** An activity provider over a manual source, with the source to answer it. */
export type ActivityFixture = {
  readonly provider: ActivityProvider;
  readonly collection: Collection<ActivityFields, Activity>;
  readonly source: ManualSource<Activity>;
};
