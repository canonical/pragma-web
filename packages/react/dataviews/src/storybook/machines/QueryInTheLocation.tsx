import type { NavigationAdapter } from "@canonical/dataviews-core";
import { type ReactElement, useSyncExternalStore } from "react";

/** The query a location carries, shown the way an address bar would. */
export default function QueryInTheLocation({
  navigation,
}: {
  readonly navigation: NavigationAdapter;
}): ReactElement {
  const query = useSyncExternalStore(navigation.subscribe, () =>
    navigation.read().toString(),
  );
  return (
    <p>
      <output aria-label="Location">{`/machines?${query}`}</output>
    </p>
  );
}
