import type { RowRecord } from "../rows/index.js";
import type { QueryCommands, QueryCommandsConfig } from "./types.js";
/**
 * Create the provider's query path: the refusal check every command and
 * every request goes through, the command boundary, and the two moves the
 * ports make — adopting an authoritative query and asking again.
 *
 * A command is applied as a coherent transition: refused at the boundary
 * when it would make the query one the source cannot execute — nothing
 * published, requested or written — and dispatched otherwise. Only the
 * refusals the command itself incurs count: a query already carrying a
 * clause the source refuses, adopted from a saved view or a link, still
 * takes the command that removes it, and any other that does not add to
 * its trouble. A command the grammar rejects is a programmer error and
 * throws.
 *
 * Every move is announced as a transition once its state is published:
 * what moved the query, the saved view open beside it, and how the move
 * enters history, by the policy. An adoption that moves only the open view
 * — a view opened over the query already in force — is a move too.
 *
 * @note Impure by design: every accepted command moves the coordinator,
 * publishes its state and announces the transition.
 */
export default function createQueryCommands<TRow extends object = RowRecord>(config: QueryCommandsConfig<TRow>): QueryCommands;
