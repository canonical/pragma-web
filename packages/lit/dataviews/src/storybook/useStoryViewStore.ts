import type {
  Persistor,
  ViewDraft,
  ViewStore,
} from "@canonical/dataviews-core";
import {
  createIndexedDBViewStore,
  type IndexedDBFactory,
} from "@canonical/dataviews-core/indexeddb";
import { useEffect, useMemo } from "storybook/preview-api";

/** A story's saved-view store, and a way to open another tab over it. */
type StoryViewStore = {
  /** It keeps the reader's arrangement too. */
  readonly store: ViewStore & Persistor;
  readonly openAnotherTab: () => ViewStore & Persistor;
};

/**
 * A saved-view store of the story's own: the browser's IndexedDB, in a
 * database no other story or visit shares, seeded once and deleted when the
 * story leaves. An application declares one store for its lifetime instead,
 * as the consumer code shows. Story-only, and called from a story's render,
 * where Storybook's hooks run.
 *
 * @param config - `seed`: the views the store holds as the story opens;
 * `indexedDB`: the browser's by default, a stand-in to show refused storage.
 * @returns The store.
 * @note Impure: names a random database, seeds it and deletes it as the
 * story leaves.
 */
export default function useStoryViewStore({
  seed = [],
  indexedDB = globalThis.indexedDB,
}: {
  readonly seed?: readonly ViewDraft[] | undefined;
  readonly indexedDB?: IndexedDBFactory | undefined;
} = {}): StoryViewStore {
  // Read once, when the story mounts.
  const setUp = useMemo(() => {
    const database = `dataviews-story-views-${Math.random().toString(36).slice(2)}`;
    const scope = {
      indexedDB,
      database,
      collection: "machines",
      partition: null,
    };
    const store = createIndexedDBViewStore(scope);
    // Seeded as the store is made: a story's effects wait for its play.
    for (const draft of seed) {
      // Storage the browser refuses is the control's to report.
      store.create(draft).catch(() => undefined);
    }
    return {
      database,
      store,
      openAnotherTab: () => createIndexedDBViewStore(scope),
    };
  }, []);
  useEffect(
    () => () => {
      // The store closes its connection when the database is deleted.
      globalThis.indexedDB?.deleteDatabase(setUp.database);
    },
    [setUp],
  );
  return setUp;
}
