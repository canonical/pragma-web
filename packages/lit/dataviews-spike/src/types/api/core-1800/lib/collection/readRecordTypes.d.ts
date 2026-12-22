import type { Schema, SchemaFieldDefinition } from "../schema/index.js";
import type { RecordTypes } from "./types.js";
/**
 * Read a collection's declared record types off its discriminator: the
 * field must exist, be a `choices` field listing its own string options —
 * record types are never the server's to name — and every
 * field scoped with `appliesTo` must name only types it declares. A
 * declaration that fails any of these throws at construction, so a
 * collection is never built over a discriminator that cannot name a
 * record's type.
 */
export default function readRecordTypes(schema: Schema<readonly SchemaFieldDefinition[]>, discriminator: string): RecordTypes;
