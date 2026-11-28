import isInPreferenceScope from "./isInPreferenceScope.js";
import spellTargetKey from "./spellTargetKey.js";
import type { JsonValue, Persistor, ViewArrangement } from "./types.js";

/** Configuration of one memory persistor. */
type MemoryPersistorConfig = {
  /**
   * The arrangement a snapshot put back, which the persistor starts holding at
   * the view it was drawn under, or as the default arrangement; none when
   * left out.
   */
  readonly restored?: ViewArrangement | undefined;
};

/**
 * Create a persistor in memory for the session, the provider's default:
 * it knows no views and starts holding the arrangement a snapshot put back.
 *
 * @note Impure by design: the persistor is the memory the preferences live in.
 */
export default function createMemoryPersistor(
  config: MemoryPersistorConfig = {},
): Persistor {
  const targets = new Map<string, Map<string, JsonValue>>();
  if (config.restored !== undefined) {
    const { view, presentation } = config.restored;
    targets.set(
      spellTargetKey(view === null ? "default" : { view }),
      new Map(Object.entries(presentation)),
    );
  }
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
