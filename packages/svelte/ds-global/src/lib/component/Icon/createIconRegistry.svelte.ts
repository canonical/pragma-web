import { SvelteMap, SvelteSet } from "svelte/reactivity";
import type { IconRegistry } from "./types.js";

/**
 * Creates the registry an `IconProvider` shares with its icons. It is
 * reactive: when the leader of an icon goes away, the next instance of that
 * icon becomes the leader and stamps the symbol.
 */
export default function createIconRegistry(): IconRegistry {
  const instances = new SvelteMap<string, SvelteSet<symbol>>();
  return {
    register(icon, instance) {
      const set = instances.get(icon);
      if (set) set.add(instance);
      else instances.set(icon, new SvelteSet([instance]));
    },
    unregister(icon, instance) {
      instances.get(icon)?.delete(instance);
    },
    isLeader(icon, instance) {
      return instances.get(icon)?.values().next().value === instance;
    },
  };
}
