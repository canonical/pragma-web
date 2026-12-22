import type { RowRecord } from "../rows/index.js";
import type { RelaySourceConfig, Source } from "./types.js";
/**
 * Create a source over a forward-paginating Relay connection. Each request
 * retains its operation, delivers a page already in the store at once,
 * fetches it, and delivers every later store change to the page — a
 * mutation or a local update — so the collection follows Relay's store
 * rather than keeping a cache of its own. Releasing unsubscribes, cancels
 * the fetch and releases the retention. A page whose fetch was forbidden
 * delivers nothing from the store, in that request or a later one, until a
 * fetch of it completes.
 *
 * A forward connection reaches a page only through the one before it: the
 * source remembers each page's end cursor per query and page size, and
 * refuses a page it has neither a token nor a remembered cursor for, as
 * after a reload onto page three. The query pages by its own `first` and
 * `after` arguments: one paging through `@connection` is refused, since
 * Relay merges its pages. A connection with no `totalCount` counts nothing
 * rather than counting zero; a page with a missing record fails rather than
 * delivering a shorter page.
 *
 * @note Impure: remembers each query's cursor trail and the pages a fetch
 * was forbidden for, and each request retains, subscribes to and fetches
 * from the Relay environment.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createRelaySource<TQuery extends {
    readonly response: unknown;
}, TRow extends object = RowRecord>(config: RelaySourceConfig<TQuery, TRow>): Source<TRow>;
