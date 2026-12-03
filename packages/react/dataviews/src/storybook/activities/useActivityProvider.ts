import { createDataViewsProvider } from "@canonical/dataviews-core";
import { useState } from "react";
import createActivitySource from "./createActivitySource.js";
import { activityCollection } from "./fixtures.js";
import type { ActivityProvider, ActivityProviderConfig } from "./types.js";

/** One provider over the review log, built once for the story. */
export default function useActivityProvider({
  source = createActivitySource,
  navigation,
}: ActivityProviderConfig = {}): ActivityProvider {
  const [provider] = useState(() =>
    createDataViewsProvider({
      collection: activityCollection,
      source: source(),
      facets: ["actor", "kind"],
      ...(navigation === undefined ? {} : { navigation }),
    }),
  );
  return provider;
}
