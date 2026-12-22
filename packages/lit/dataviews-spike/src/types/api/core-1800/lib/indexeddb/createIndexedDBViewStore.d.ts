import { type Persistor } from "../presentation/index.js";
import type { ViewStore } from "../views/index.js";
import type { IndexedDBViewStoreConfig } from "./types.js";
/**
 * Create a local-first view store over IndexedDB, scoped at construction
 * to one collection and one partition of one application's database. It
 * implements both the view store and the persistor, so one object may
 * serve a provider's `views` and its `persistor`.
 *
 * View edits are transactional: an update or removal names the revision it
 * was made against, and a stale one is an explicit conflict rather than a
 * silent overwrite — so two tabs editing one view conflict. Presentation
 * preferences are stored one record per key and patched atomically, so two
 * tabs changing different keys both keep their change; a clear removes its
 * scope's keys at one target in one transaction. Records in a format
 * this store does not know are reported and left untouched, so an older
 * client never destroys a newer one's data.
 *
 * Storage the browser blocks, has no room in, or cannot open rejects with
 * the platform's error as the cause; nothing falls back to memory and
 * claims to persist. Other tabs' writes reach `subscribe` through a
 * BroadcastChannel where the platform has one. Import it explicitly from
 * `@canonical/dataviews-core/indexeddb`.
 *
 * @note Impure by design: building it opens a channel to the other tabs of
 * its scope, and every call is storage I/O through its connection.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createIndexedDBViewStore(config: IndexedDBViewStoreConfig): ViewStore & Persistor;
