import { NO_PRESENTATION } from "./constants.js";
import isInPreferenceScope from "./isInPreferenceScope.js";
import type {
  JsonValue,
  PreferenceLayer,
  PreferencePatch,
  PreferenceScope,
  ViewPresentation,
} from "./types.js";

/** One clear, with the change it was and whether the store has it yet. */
type Cleared = {
  readonly scopes: readonly PreferenceScope[] | undefined;
  readonly token: number;
  /** A retried clear is still reported until it settles. */
  readonly status: "sent" | "landed" | "failed" | "retrying";
};

/**
 * Create one target's preference layer: its values, the change that last
 * wrote each key, the keys sent and not yet answered, and the keys whose
 * last write failed. A read is settled into it key by key, so a change not
 * yet sent when the read began, one still in flight, or one whose write
 * failed keeps its value: the read cannot know it. It holds `initial` until
 * the first read or change, and a read replaces what it held.
 *
 * @note Impure by design: the layer holds the values and the bookkeeping
 * of one target's preferences, and every method changes them in place.
 */
export default function createPreferenceLayer(
  initial: ViewPresentation = NO_PRESENTATION,
): PreferenceLayer {
  let values: Record<string, JsonValue> = { ...initial };
  const changed = new Map<string, number>();
  const sent = new Set<string>();
  const failed = new Set<string>();
  /** The clears a read may not know yet: unlanded, or landed after it began. */
  let cleared: readonly Cleared[] = [];
  let settled = false;

  const change = (patch: PreferencePatch, token: number): void => {
    for (const [key, value] of Object.entries(patch)) {
      if (value === undefined) {
        delete values[key];
      } else {
        values[key] = value;
      }
      changed.set(key, token);
    }
  };

  return {
    get values() {
      return values;
    },
    get settled() {
      return settled;
    },
    change,
    clear(scopes, token) {
      const keys = Object.keys(values).filter((key) =>
        isInPreferenceScope(key, scopes),
      );
      change(Object.fromEntries(keys.map((key) => [key, undefined])), token);
      cleared = [...cleared, { scopes, token, status: "sent" }];
      return keys;
    },
    markCleared(token, isFailed) {
      cleared = cleared.map((clear) =>
        clear.token === token
          ? { ...clear, status: isFailed ? "failed" : "landed" }
          : clear,
      );
    },
    retryClears(token) {
      const failing = cleared.filter(({ status }) => status === "failed");
      cleared = cleared.map((clear) =>
        clear.status === "failed"
          ? { ...clear, token, status: "retrying" }
          : clear,
      );
      return failing.map(({ scopes }) => scopes);
    },
    settle(read, since, began) {
      // A clear landed before the read began is one it knows.
      cleared = cleared.filter(
        ({ token, status }) => status !== "landed" || token > began,
      );
      // A clear hides a read key only while the key is unchanged since.
      const next: Record<string, JsonValue> = Object.fromEntries(
        Object.entries(read).filter(
          ([key]) =>
            !cleared.some(
              ({ scopes, token }) =>
                isInPreferenceScope(key, scopes) &&
                (changed.get(key) ?? 0) <= token,
            ),
        ),
      );
      for (const [key, token] of changed) {
        if (token <= since && !sent.has(key) && !failed.has(key)) {
          continue;
        }
        // An own property only: a key naming a prototype member has no
        // value just because the prototype has that member.
        const value = Object.hasOwn(values, key) ? values[key] : undefined;
        if (value === undefined) {
          delete next[key];
        } else {
          next[key] = value;
        }
      }
      values = next;
      settled = true;
    },
    readChangeToken(key) {
      return changed.get(key);
    },
    markSent(keys) {
      for (const key of keys) {
        sent.add(key);
      }
    },
    markWritten(keys) {
      for (const key of keys) {
        sent.delete(key);
        failed.delete(key);
      }
    },
    markFailed(keys) {
      for (const key of keys) {
        sent.delete(key);
        failed.add(key);
      }
    },
    listUnsaved() {
      return Object.fromEntries([...failed].map((key) => [key, values[key]]));
    },
    hasFailed() {
      return (
        failed.size > 0 ||
        cleared.some(
          ({ status }) => status === "failed" || status === "retrying",
        )
      );
    },
  };
}
