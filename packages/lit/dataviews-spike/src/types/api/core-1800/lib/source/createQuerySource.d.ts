import type { RowRecord } from "../rows/index.js";
import type { QuerySourceConfig, Source } from "./types.js";
/**
 * Create a source over an observable query client such as TanStack Query.
 * Each request attaches one observer to the query keyed by its canonical
 * query and window, so two requests for the same query share the client's
 * cache entry; a cached page is delivered at attach time, and every later
 * observation — a refetch, an invalidation, a store write — is delivered
 * too. Releasing detaches the observer and leaves the cache alone.
 *
 * A query whose fetch was forbidden delivers no success, in that request or
 * a later one, until a fetch of it completes: a write into its cache, such
 * as an optimistic update, is no grant of access.
 *
 * Unchanged observations are recognised by reference, so the client must
 * hand back the same `data` reference while the payload has not changed.
 *
 * @note Impure: remembers the pages a fetch was forbidden for, and each
 * request subscribes to the query client.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createQuerySource<TRow extends object = RowRecord>(config: QuerySourceConfig<TRow>): Source<TRow>;
