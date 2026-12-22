import type {
  DataViewsProvider,
  DataViewsState,
  Query,
} from "@canonical/dataviews-core";
import { readProviderHost } from "@canonical/dataviews-core/bindings";
import { createSubscriber } from "svelte/reactivity";
import type { DataViewsValue } from "./useDataViewsValue.svelte.js";

/**
 * The spelling of a destination a link or a GET form leads to, following the
 * query, the open view and the location's other parameters.
 */
export default function useDestination(
  getProvider: () => DataViewsProvider,
  readDestination: (state: DataViewsState<object>) => Query,
): DataViewsValue<string | null> {
  const host = $derived(readProviderHost(getProvider()));
  const subscribe = $derived.by(() => {
    const { state, view, location } = host;
    return createSubscriber((update) => {
      const stops = [
        view.subscribe(update),
        location?.subscribe(update),
        state.subscribe(update),
      ];
      return () => {
        for (const stop of stops) stop?.();
      };
    });
  });
  const current = $derived.by(() => {
    subscribe();
    return (
      host.spellQuery(readDestination(host.state.get()))?.toString() ?? null
    );
  });
  return {
    get current() {
      return current;
    },
  };
}
