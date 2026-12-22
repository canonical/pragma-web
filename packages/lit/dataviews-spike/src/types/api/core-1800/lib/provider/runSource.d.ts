import type { RowRecord } from "../rows/index.js";
import type { SchemaFieldDefinition } from "../schema/index.js";
import type { SourceRun, SourceRunConfig } from "./types.js";
/**
 * Run a source against the host's request lifecycle. The host issues
 * request identities; the run executes exactly the newest one, drops
 * completions from released or superseded executions, refuses a request
 * the source has not declared support for before it costs a round trip,
 * holds every count to what the declaration allows, and republishes a
 * later delivery of the same query under a fresh identity so retained rows
 * never carry another request's provenance. Cache and retry stay the
 * source's.
 *
 * Construction checks the declaration against the source's ports and
 * subscribes to nothing: `observe()` starts, and the release it returns
 * stops the live request and detaches from the host — never the source's
 * own client or cache. Rows published while nothing ran them are taken up
 * on `observe()` under the request they answer, so the source is live
 * again without asking for the page anew. Unobserved, `completePending()`
 * completes the pending request from what the source can read within the
 * call, starting and subscribing to nothing.
 *
 * @note Impure by design: observing subscribes to the host and starts the
 * source executing, and completing a pending request unobserved reads the
 * source and completes the host's request; that is what a port run is for.
 */
export default function runSource<TFields extends readonly SchemaFieldDefinition[], TRow extends object = RowRecord>(config: SourceRunConfig<TFields, TRow>): SourceRun;
