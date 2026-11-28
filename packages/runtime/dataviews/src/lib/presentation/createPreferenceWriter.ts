import { describeError } from "../source/index.js";
import { WRITE_DEADLINE, WRITE_DELAY } from "./constants.js";
import isInPreferenceScope from "./isInPreferenceScope.js";
import spellTargetKey from "./spellTargetKey.js";
import type {
  JsonValue,
  KeptLayer,
  PreferenceResult,
  PreferenceWriter,
  PreferenceWriterConfig,
} from "./types.js";

/** A change gathering to be written: its target's layer and the merged patch. */
type Gathered = KeptLayer & {
  readonly patch: Record<string, JsonValue | undefined>;
};

/**
 * Create the write-behind every presentation change goes through. A change
 * is applied to its layer at once and gathered by target; the gathered
 * patches are written `WRITE_DELAY` after the last change of a burst, or
 * `WRITE_DEADLINE` after its first while changes keep coming, and on
 * demand through `flush`. A clear removes a scope's keys from a layer at
 * once, drops the changes in it still gathering, and is sent as one call
 * of the store's own clear. Each key is marked sent, then
 * written or failed — only while the change that sent it still owns the
 * key — and the presentation is told to publish after every settlement. A
 * write the store answers `missing` is final: the view is gone, so the
 * change is neither kept nor retried, and the presentation forgets it.
 *
 * @note Impure by design: the writer holds the changes gathering to be
 * written and the timer that writes them, and reads the clock.
 */
export default function createPreferenceWriter(
  config: PreferenceWriterConfig,
): PreferenceWriter {
  const { store, publish, forget } = config;
  /** Changes not yet written, merged by target. */
  const queued = new Map<string, Gathered>();
  let changes = 0;
  /** The last change a flush has sent. */
  let flushed = 0;
  /** Why the latest failed write failed. */
  let failure = "";
  let flushing: ReturnType<typeof setTimeout> | null = null;
  /** When the changes now gathering must be written, whatever else comes. */
  let deadline = 0;

  /**
   * Send one write of a layer's keys, each marked sent, then written or
   * failed while the change that sent it still owns the key. A target the
   * store answers `missing` for is forgotten.
   */
  const send = (
    { layer, target }: KeptLayer,
    keys: readonly string[],
    write: () => Promise<PreferenceResult>,
    clear?: number,
  ): void => {
    // Each key as written; a change made since owns the key now.
    const written = keys.map(
      (key) => [key, layer.readChangeToken(key)] as const,
    );
    layer.markSent(keys);
    const settle = (reason: string | null): void => {
      const kept = written
        .filter(([key, token]) => layer.readChangeToken(key) === token)
        .map(([key]) => key);
      if (reason === null) {
        layer.markWritten(kept);
      } else {
        layer.markFailed(kept);
        failure = reason;
      }
      if (clear !== undefined) {
        layer.markCleared(clear, reason !== null);
      }
      publish();
    };
    void write().then(
      (result) => {
        if (result.status === "missing") {
          forget(target);
        }
        settle(null);
      },
      (error: unknown) => {
        settle(describeError(error));
      },
    );
  };

  const flush = (): void => {
    flushed = changes;
    if (flushing !== null) {
      clearTimeout(flushing);
      flushing = null;
    }
    for (const { layer, target, patch } of queued.values()) {
      send({ layer, target }, Object.keys(patch), () =>
        store.patchPresentation(target, patch),
      );
    }
    queued.clear();
  };

  const persist: PreferenceWriter["persist"] = ({ layer, target }, patch) => {
    const token = ++changes;
    const key = spellTargetKey(target);
    const gathered = queued.get(key)?.patch ?? {};
    layer.change(patch, token);
    Object.assign(gathered, patch);
    queued.set(key, { layer, target, patch: gathered });
    const now = Date.now();
    if (flushing === null) {
      deadline = now + WRITE_DEADLINE;
    } else {
      clearTimeout(flushing);
    }
    // A burst whose timer was held past the deadline is written on the next
    // turn: the delay is never negative.
    flushing = setTimeout(
      flush,
      Math.max(0, Math.min(WRITE_DELAY, deadline - now)),
    );
  };

  return {
    persist,
    flush,
    clear(kept, scopes) {
      const token = ++changes;
      const keys = kept.layer.clear(scopes, token);
      // A change still gathering in the scope goes with it, never written
      // after the clear.
      const target = spellTargetKey(kept.target);
      const left = Object.entries(queued.get(target)?.patch ?? {}).filter(
        ([key]) => !isInPreferenceScope(key, scopes),
      );
      if (left.length === 0) {
        queued.delete(target);
      } else {
        queued.set(target, { ...kept, patch: Object.fromEntries(left) });
      }
      send(
        kept,
        keys,
        () => store.clearPresentation(kept.target, scopes),
        token,
      );
    },
    resend(kept) {
      const token = ++changes;
      const retried = kept.layer.retryClears(token);
      // Every failed clear goes again in one call, all of it if any was.
      const scopes = retried.every((scope) => scope !== undefined)
        ? [...new Set(retried.flat())]
        : undefined;
      if (retried.length > 0) {
        send(
          kept,
          [],
          () => store.clearPresentation(kept.target, scopes),
          token,
        );
      }
      // A key changed since a failed clear is newer than it, so it is
      // written again after the clear.
      const unsaved = {
        ...Object.fromEntries(
          Object.entries(kept.layer.values).filter(
            ([key]) => retried.length > 0 && isInPreferenceScope(key, scopes),
          ),
        ),
        ...kept.layer.listUnsaved(),
      };
      if (Object.keys(unsaved).length > 0) {
        persist(kept, unsaved);
      }
    },
    get flushed() {
      return flushed;
    },
    get changed() {
      return changes;
    },
    get failure() {
      return failure;
    },
  };
}
