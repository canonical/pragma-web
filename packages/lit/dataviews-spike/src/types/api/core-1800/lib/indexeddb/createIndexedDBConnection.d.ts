import type { IndexedDBConnection, IndexedDBConnectionConfig } from "./types.js";
/**
 * Create the connection one store drives its database through: it opens
 * the database on first use and again after the platform closes it, runs
 * each call as one transaction over the stores its scope names — both by
 * default — and announces every committed write to this tab's listeners
 * and, through a BroadcastChannel where the platform has one, to every
 * other tab's.
 *
 * Storage the browser blocks, has no room in, or cannot open rejects with
 * the platform's error as the cause; nothing falls back to memory. A
 * disposed connection rejects every later call, delivers no read begun
 * before, and tells no listener here — other tabs still hear a write that
 * commits after dispose.
 *
 * @note Impure by design: the connection holds the open database, the
 * listeners and the channel to other tabs.
 */
export default function createIndexedDBConnection(config: IndexedDBConnectionConfig): IndexedDBConnection;
