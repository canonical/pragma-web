import type { RowRecord } from "../rows/index.js";
import type { QueryCoordinator, QueryCoordinatorConfig } from "./types.js";
/**
 * Create the query coordinator: one owner of query/window coherence and
 * the request lifecycle. Requests carry instance-bound identities and a
 * reset drops the pending one; only the completion of the most recently
 * issued request publishes, once. The
 * authority for the applied query (for example the browser URL) and the
 * execution of requests are the provider's ports, wired above this layer.
 *
 * @note Impure by design: the coordinator is a record holding the query,
 * the window and the result, and every command mutates it; the handle is
 * the one place that state lives.
 */
export default function createQueryCoordinator<TRow extends object = RowRecord>(config?: QueryCoordinatorConfig): QueryCoordinator<TRow>;
