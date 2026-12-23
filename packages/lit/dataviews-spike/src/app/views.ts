import { createSavedViews } from "@canonical/dataviews-core";
import { createIndexedDBViewStore } from "@canonical/dataviews-core/indexeddb";

/** The reader's own views, kept in the browser. */
export const createViewStore = () =>
  createIndexedDBViewStore({
    // None on a server, which never reads it.
    indexedDB: globalThis.indexedDB,
    database: "cves",
    collection: "cves",
    partition: null,
  });

export const createViews = () => createSavedViews(createViewStore());
