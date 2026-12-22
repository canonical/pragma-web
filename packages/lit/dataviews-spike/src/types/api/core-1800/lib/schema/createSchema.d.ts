import type { Schema, SchemaFieldDefinition } from "./types.js";
/**
 * Create the collection schema: the one coherent construction path from
 * which field names, applied semantic types, input validation and schema
 * enforcement are inferred. Literal field names and options are inferred
 * without an `as const` annotation.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function createSchema<const TFields extends readonly SchemaFieldDefinition[]>(fields: TFields): Schema<TFields>;
