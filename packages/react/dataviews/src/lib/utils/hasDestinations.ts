import type { ProviderHost } from "@canonical/dataviews-core/bindings";

/**
 * Whether a provider spells destinations: only an adapter with `spellHref`
 * leads anywhere, so only then does a no-JS link or form render.
 */
export default function hasDestinations(
  host: Pick<ProviderHost, "navigation">,
): boolean {
  return host.navigation.spellHref !== undefined;
}
