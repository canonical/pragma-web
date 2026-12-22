import {
  createLoadedSource,
  type LoadedAnswer,
  type LoadedSource,
  type SourceCapabilities,
} from "@canonical/dataviews-core";
import { untrack } from "svelte";
import { refreshAll } from "$app/navigation";

/** The page's `load` as a source: each answer it gives goes to the table. */
export default function useLoadedSource<TRow extends object>(
  readLoaded: () => LoadedAnswer<TRow>,
  config: { readonly capabilities: SourceCapabilities },
): LoadedSource<TRow> {
  const source = createLoadedSource<TRow>({
    ...config,
    loaded: untrack(readLoaded),
    reload: () => refreshAll(),
  });
  $effect.pre(() => source.accept(readLoaded()));
  return source;
}
