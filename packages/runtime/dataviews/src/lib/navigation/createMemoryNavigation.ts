import { assertInvariant } from "../assertion/index.js";
import type {
  MemoryNavigation,
  MemoryNavigationConfig,
  NavigateOptions,
} from "./types.js";

/**
 * Create a memory navigation adapter, the provider's default: a history
 * stack of its own, stepped by `back` and `forward`, and no `spellHref`.
 *
 * @note Impure: holds its stack and notifies its subscribers.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createMemoryNavigation(
  config: MemoryNavigationConfig = {},
): MemoryNavigation {
  const entries = [new URLSearchParams(config.params ?? "").toString()];
  let at = 0;
  const listeners = new Set<() => void>();

  const notify = (): void => {
    for (const listener of [...listeners]) {
      listener();
    }
  };

  /** Stand on the entry `by` steps away, when the stack has one. */
  const step = (by: number): boolean => {
    const next = at + by;
    if (next < 0 || next >= entries.length) {
      return false;
    }
    at = next;
    notify();
    return true;
  };

  return {
    read(): URLSearchParams {
      return new URLSearchParams(
        assertInvariant(entries.at(at), "the stack holds its position"),
      );
    },
    navigate(params: URLSearchParams, options: NavigateOptions): void {
      if (options.history === "push") {
        entries.splice(at + 1, entries.length, params.toString());
        at += 1;
      } else {
        entries[at] = params.toString();
      }
      notify();
    },
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    back: () => step(-1),
    forward: () => step(1),
  };
}
