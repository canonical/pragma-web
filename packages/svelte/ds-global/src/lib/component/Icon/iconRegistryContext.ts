import { getContext, setContext } from "svelte";
import type { IconRegistry } from "./types.js";

const ICON_REGISTRY = Symbol("icon registry");

/**
 * Provides an icon registry to the icons inside the calling component.
 * @note Impure: sets component context; call during component initialisation.
 */
export function setIconRegistryContext(registry: IconRegistry): void {
  setContext(ICON_REGISTRY, registry);
}

/**
 * Returns the enclosing provider's icon registry; `undefined` outside one.
 * @note Impure: reads component context; call during component initialisation.
 */
export function getIconRegistryContext(): IconRegistry | undefined {
  return getContext<IconRegistry | undefined>(ICON_REGISTRY);
}
