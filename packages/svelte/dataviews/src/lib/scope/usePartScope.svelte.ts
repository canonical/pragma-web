import rootContext from "./rootContext.js";
import type { GivenScope, PartScope } from "./types.js";
import useScope from "./useScope.svelte.js";

const [getRoot, , hasRoot] = rootContext;

/**
 * What a part that takes an optional provider works with: the enclosing
 * root's scope, or its own where it was given a provider. Called while the
 * part initialises.
 *
 * @param part - The part's name, for its errors.
 * @param read - Reads the provider, messages and labels the part was given.
 * @returns The scope, each member read as it changes.
 * @throws Over a provider `createDataViewsProvider` did not build, and with
 * neither a provider nor a root.
 */
export default function usePartScope(
  part: string,
  read: () => GivenScope,
): PartScope {
  return useScope(part, read, hasRoot() ? getRoot() : undefined);
}
