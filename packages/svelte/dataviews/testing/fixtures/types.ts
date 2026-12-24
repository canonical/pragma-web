import type { DataViewsProvider } from "@canonical/dataviews-core";
import type {
  Machine,
  machineCollection,
} from "@canonical/dataviews-core/testing";

/** The provider the fixture pages read: over the example machines. */
export type FixtureProvider = DataViewsProvider<
  (typeof machineCollection)["schema"]["fields"],
  Machine
>;
