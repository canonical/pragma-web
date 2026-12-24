import type {
  LoadedAnswer,
  LoadedSource,
  SourceCapabilities,
} from "@canonical/dataviews-core";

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
declare function useLoadedSource<TRow extends object>(
  readLoaded: () => LoadedAnswer<TRow>,
  config: { readonly capabilities: SourceCapabilities },
): LoadedSource<TRow>;

export default useLoadedSource;
