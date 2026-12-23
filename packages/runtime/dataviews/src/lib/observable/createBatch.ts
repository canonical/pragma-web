import type { Batch } from "./types.js";

/**
 * Create a batch: one commit over several channels, which take each value
 * at once and notify, each once, when the outermost move ends.
 *
 * @note Impure: holds the depth of the moves running and the notifications
 * they hold.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createBatch(): Batch {
  let depth = 0;
  const held = new Set<() => void>();

  return {
    run<T>(move: () => T): T {
      depth += 1;
      try {
        return move();
      } finally {
        depth -= 1;
        if (depth === 0) {
          // Taken before any runs: a listener that moves again starts a
          // commit of its own, which notifies as it ends.
          const notifications = [...held];
          held.clear();
          for (const notify of notifications) {
            notify();
          }
        }
      }
    },
    hold(notify: () => void): boolean {
      if (depth === 0) {
        return false;
      }
      held.add(notify);
      return true;
    },
  };
}
