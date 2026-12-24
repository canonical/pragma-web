import type { ReadonlyChannel } from "@canonical/dataviews-core";

/** A channel a test publishes on. */
type TestChannel<TValue> = ReadonlyChannel<TValue> & {
  readonly set: (value: TValue) => void;
};

/**
 * Make a channel for a test: it holds one value, and tells its subscribers
 * each time the test sets another.
 *
 * @param initial - The value it starts with.
 * @returns The channel, and what sets it.
 */
export default function createTestChannel<TValue>(
  initial: TValue,
): TestChannel<TValue> {
  let held = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => held,
    set: (value) => {
      held = value;
      for (const listener of [...listeners]) {
        listener();
      }
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
