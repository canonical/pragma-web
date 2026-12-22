import type { Collection } from "../collection/index.js";
import type { SchemaFieldDefinition } from "../schema/index.js";
import type { CapabilityDeclaration, SourceCapabilities } from "./types.js";
/**
 * Build the complete, frozen capability record a source publishes from
 * what its author declares, typed against the collection's schema.
 *
 * Every member the author leaves out is refused — no filter on that field,
 * no search, no sort, counts unknown, no actions, no facets — so the
 * unanswered case is the safe case; a member the schema cannot check — an
 * unknown field, an operator its kind does not accept or a facet over text —
 * is refused with a thrown error at construction rather than at the first
 * request. The grouping and selection blocks are not declarable: no shipped
 * source can execute either, and the record refuses both.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function declareCapabilities<const TFields extends readonly SchemaFieldDefinition[], TRow extends object>(collection: Collection<TFields, TRow>, declaration: CapabilityDeclaration<TFields>): SourceCapabilities;
