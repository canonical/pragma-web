import {
  createLoadedSource,
  type LoadedAnswer,
  type LoadedSource,
  type SourceCapabilities,
} from "@canonical/dataviews-core";
import { untrack } from "svelte";
import { refreshAll } from "$app/navigation";

/**
 * What the page's `load` answers, as a source: each answer goes to the table,
 * and a refresh runs `load` again. Called while a component initialises.
 *
 * @param readLoaded - Reads the answer from the page's data, so that it is
 * followed.
 * @param config - What the server can do with a query; anything left out is
 * refused.
 * @returns What a provider takes as `source`.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move.
 */
export default function useLoadedSource<TRow extends object>(
  readLoaded: () => LoadedAnswer<TRow>,
  config: { readonly capabilities: SourceCapabilities },
): LoadedSource<TRow> {
  const source = createLoadedSource<TRow>({
    capabilities: config.capabilities,
    loaded: untrack(readLoaded),
    // `refreshAll` runs `load` again and keeps the page's state, which a
    // shallow move of the address has written.
    reload: () => refreshAll(),
  });
  // Hands the source each answer of `load` as the page's data brings it,
  // before the table draws: the answer it started with is accepted again,
  // which does nothing.
  $effect.pre(() => {
    const answer = readLoaded();
    untrack(() => source.accept(answer));
  });
  return source;
}
