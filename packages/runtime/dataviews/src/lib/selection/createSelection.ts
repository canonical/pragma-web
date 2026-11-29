import { createChannel, protectChannel } from "../observable/index.js";
import type { Selection, SelectionState } from "./types.js";

const areSetsEqual = (
  a: ReadonlySet<string>,
  b: ReadonlySet<string>,
): boolean => {
  if (a.size !== b.size) {
    return false;
  }
  for (const id of a) {
    if (!b.has(id)) {
      return false;
    }
  }
  return true;
};

/**
 * Create one selection record: explicit record identities with a valid
 * empty state. The record owns only the identity set; row data, counts and
 * operations stay with their own owners.
 *
 * @note Impure: holds the selected identities and publishes each change.
 */
export default function createSelection(
  initial: readonly string[] = [],
): Selection {
  const channel = createChannel<SelectionState>(
    Object.freeze({ ids: new Set(initial), revision: 0 }),
  );

  const publish = (ids: Set<string>): boolean => {
    const current = channel.get();
    if (areSetsEqual(current.ids, ids)) {
      return false;
    }
    return channel.set(Object.freeze({ ids, revision: current.revision + 1 }));
  };

  return {
    state: protectChannel(channel),
    toggle(id: string): boolean {
      const next = new Set(channel.get().ids);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return publish(next);
    },
    set(ids: readonly string[]): boolean {
      return publish(new Set(ids));
    },
    add(ids: readonly string[]): boolean {
      const next = new Set(channel.get().ids);
      for (const id of ids) {
        next.add(id);
      }
      return publish(next);
    },
    remove(ids: readonly string[]): boolean {
      const next = new Set(channel.get().ids);
      for (const id of ids) {
        next.delete(id);
      }
      return publish(next);
    },
    clear(): boolean {
      return publish(new Set());
    },
  };
}
