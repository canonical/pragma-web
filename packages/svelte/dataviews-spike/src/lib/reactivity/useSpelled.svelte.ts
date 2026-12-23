import { watchDestinations } from "@canonical/dataviews-core/bindings";
import type { DataViewsRoot } from "../DataViews/context.js";
import readChannel from "./readChannel.js";

/**
 * What the core spells from the query, the answer and the address, spelled
 * again as any of them moves.
 */
export default function useSpelled<TValue>(
  root: DataViewsRoot,
  spell: () => TValue,
): { readonly current: TValue } {
  const destinations = $derived(watchDestinations(root.provider));
  const current = $derived.by(() => {
    const { query, result } = root.provider.store;
    readChannel(query.state);
    readChannel(result.state);
    readChannel(destinations);
    return spell();
  });
  return {
    get current() {
      return current;
    },
  };
}
