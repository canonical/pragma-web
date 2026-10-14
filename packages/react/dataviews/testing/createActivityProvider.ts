import { createDataViewsProvider } from "@canonical/dataviews-core";
import {
  buildPage,
  createManualSource,
} from "@canonical/dataviews-core/testing";
import { ACTIVITY_CAPABILITIES, activities } from "./activities.js";
import type {
  Activity,
  ActivityFixture,
  ActivityProviderConfig,
} from "./activities.types.js";

/**
 * A provider over the activity collection and a manual source. Given `rows`,
 * every request is answered at once with them; otherwise the test delivers
 * through `source.readLatest().deliver(...)` after the timeline has observed
 * the provider.
 */
export default function createActivityProvider({
  rows,
  capabilities = ACTIVITY_CAPABILITIES,
  ...rest
}: ActivityProviderConfig = {}): ActivityFixture {
  const source = createManualSource<Activity>({
    ...rest,
    capabilities,
    ...(rows === undefined ? {} : { answer: () => buildPage(rows) }),
  });
  const provider = createDataViewsProvider({
    collection: activities,
    source: source.source,
    facets: ["actor", "kind"],
  });
  return { provider, collection: activities, source };
}
