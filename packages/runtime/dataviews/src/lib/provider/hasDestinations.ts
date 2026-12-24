import readAnyProviderHost from "./readAnyProviderHost.js";
import type { AnyDataViewsProvider } from "./types.js";

/**
 * Whether a provider's links and GET forms lead somewhere without scripts:
 * only a navigation adapter with `spellHref` spells an address.
 *
 * @param provider - The provider.
 * @returns Whether it does.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function hasDestinations(
  provider: AnyDataViewsProvider,
): boolean {
  return readAnyProviderHost(provider).navigation.spellHref !== undefined;
}
