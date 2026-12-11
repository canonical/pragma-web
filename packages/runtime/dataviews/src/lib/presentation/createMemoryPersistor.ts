import isInPreferenceScope from "./isInPreferenceScope.js";
import spellTargetKey from "./spellTargetKey.js";
import type { JsonValue, Persistor } from "./types.js";

/**
 * Create a persistor in memory for the session, the provider's default:
 * it knows no views and starts empty.
 *
 * @note Impure by design: the persistor is the memory the preferences live in.
 */
export default function createMemoryPersistor(): Persistor {
  const targets = new Map<string, Map<string, JsonValue>>();
  const listeners = new Set<() => void>();
  /** Tell every listener of a write, before the write resolves. */
  const announce = (): void => {
    for (const listener of listeners) {
      listener();
    }
  };

  return {
    readPresentation(target) {
      return Promise.resolve(
        Object.fromEntries(targets.get(spellTargetKey(target)) ?? []),
      );
    },
    patchPresentation(target, patch) {
      const key = spellTargetKey(target);
      const entries = targets.get(key) ?? new Map<string, JsonValue>();
      targets.set(key, entries);
      for (const [name, value] of Object.entries(patch)) {
        if (value === undefined) {
          entries.delete(name);
        } else {
          entries.set(name, value);
        }
      }
      announce();
      return Promise.resolve({ status: "saved" });
    },
    clearPresentation(target, scopes) {
      const entries = targets.get(spellTargetKey(target)) ?? new Map();
      for (const name of [...entries.keys()]) {
        if (isInPreferenceScope(name, scopes)) {
          entries.delete(name);
        }
      }
      announce();
      return Promise.resolve({ status: "saved" });
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
