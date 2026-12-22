import type { RowRecord } from "../rows/index.js";
import type { SchemaFieldDefinition } from "../schema/index.js";
import type { FilterInputs, FilterInputsConfig } from "./types.js";
/**
 * Create the filter records of one mounted root: one per field and legal
 * operator of the provider's schema, editing the provider's query through
 * its host. The records are the root's, not the provider's — two roots on
 * one provider share the applied query and never each other's half-typed
 * input — and `observe()` keeps every applied mirror in step with the
 * query as the location, a saved view or a reset moves it. A move of the
 * location — Back, Forward, a pasted URL — also ends every input session:
 * what was being typed goes, and each input shows what is applied.
 *
 * Construction reads the query once and subscribes to nothing.
 *
 * @note Impure by design: the records hold what a person is typing, and
 * observing subscribes to the provider's state and its transitions.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createFilterInputs<TFields extends readonly SchemaFieldDefinition[], TRow extends object = RowRecord>(config: FilterInputsConfig<TFields, TRow>): FilterInputs<TFields>;
