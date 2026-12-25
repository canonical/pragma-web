/** What the stories share: the machines' provider, and how one is set up. */

import type {
  DataViewsLabels,
  DataViewsMessages,
  DataViewsProvider,
  DataViewsProviderConfig,
  NavigationAdapter,
  Persistor,
  Source,
  ViewStore,
} from "@canonical/dataviews-core";
import type {
  Machine,
  machineCollection,
} from "@canonical/dataviews-core/testing";

/** The fields of the stories' machine collection. */
export type MachineFields = typeof machineCollection.schema.fields;

/** The provider every machine story reads. */
export type MachineProvider = DataViewsProvider<MachineFields, Machine>;

/** How one story sets its provider up. */
export type MachineProviderConfig = {
  /** Builds the story's own source: the default answers at once. */
  readonly source?: (() => Source<Machine>) | undefined;
  /** The query the provider starts from, as the URL spells it. */
  readonly query?: string | undefined;
  /** Commands issued once the provider is built: a sort, a selection. */
  readonly prepare?: ((provider: MachineProvider) => void) | undefined;
  /** Builds the navigation adapter; left out, the query lives in memory. */
  readonly navigation?: (() => NavigationAdapter) | undefined;
  /** Where the saved views and the viewer's arrangement are kept. */
  readonly store?: (ViewStore & Persistor) | undefined;
  /** The fields whose facets every request asks for; none by default. */
  readonly facets?: DataViewsProviderConfig<MachineFields, Machine>["facets"];
};

/** The words a story's args may replace. */
export type StoryWords = {
  readonly messages?: Partial<DataViewsMessages> | undefined;
};

/** The words, and the names of the machines' data. */
export type StoryNames = StoryWords & {
  readonly labels?: DataViewsLabels<MachineFields> | undefined;
};
