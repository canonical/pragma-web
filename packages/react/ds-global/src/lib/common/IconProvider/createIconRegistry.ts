import type { IconRegistry } from "./types.js";

/** Adds an instance to the named icon's set, keeping insertion order. */
const add = (
  sets: Map<string, Set<string>>,
  icon: string,
  instance: string,
): void => {
  const set = sets.get(icon);
  if (set) set.add(instance);
  else sets.set(icon, new Set([instance]));
};

/** Returns the first instance of a set, if any. */
const findFirst = (set: Set<string> | undefined): string | undefined =>
  set?.values().next().value;

/**
 * Creates the registry an `IconProvider` shares with its icons. When the
 * leader of an icon goes away, the next instance of that icon becomes the
 * leader and stamps the symbol.
 */
export default function createIconRegistry(): IconRegistry {
  const claimed = new Map<string, Set<string>>();
  const mounted = new Map<string, Set<string>>();
  const listeners = new Set<() => void>();
  const notify = () => {
    for (const listener of listeners) listener();
  };
  return {
    claim(icon, instance) {
      add(claimed, icon, instance);
    },
    register(icon, instance) {
      add(claimed, icon, instance);
      add(mounted, icon, instance);
      notify();
    },
    unregister(icon, instance) {
      claimed.get(icon)?.delete(instance);
      mounted.get(icon)?.delete(instance);
      notify();
    },
    isLeader(icon, instance) {
      const leaders = mounted.get(icon);
      return (
        (leaders?.size ? findFirst(leaders) : findFirst(claimed.get(icon))) ===
        instance
      );
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
